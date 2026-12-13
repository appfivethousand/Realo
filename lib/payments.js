import crypto from "node:crypto";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, Timestamp, getFirestore } from "firebase-admin/firestore";

const PAYSTACK_API = "https://api.paystack.co";
export const ANNUAL_PASS_AMOUNT_KOBO = 1_000_000; // ₦10,000
export const ANNUAL_PASS_CURRENCY = "NGN";
const PASS_DURATION_MS = 365 * 24 * 60 * 60 * 1000;

let cachedAdminApp;

export function getAdminApp() {
  if (cachedAdminApp) return cachedAdminApp;
  if (getApps().length) {
    cachedAdminApp = getApps()[0];
    return cachedAdminApp;
  }

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT is not configured in Vercel.");
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(raw);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT must contain the complete service-account JSON.");
  }

  if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT is missing project_id, client_email, or private_key.");
  }

  serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");
  cachedAdminApp = initializeApp({
    credential: cert(serviceAccount),
    projectId: serviceAccount.project_id,
  });
  return cachedAdminApp;
}

export function getDb() {
  return getFirestore(getAdminApp());
}

export async function requireUser(req) {
  const authorization = req.headers.authorization || req.headers.Authorization || "";
  const match = String(authorization).match(/^Bearer\s+(.+)$/i);
  if (!match) {
    const error = new Error("Sign in is required before making a payment.");
    error.statusCode = 401;
    throw error;
  }

  try {
    return await getAuth(getAdminApp()).verifyIdToken(match[1]);
  } catch {
    const error = new Error("Your sign-in session is invalid or expired. Please sign in again.");
    error.statusCode = 401;
    throw error;
  }
}

function getPaystackKey() {
  const key = String(process.env.PAYSTACK_SECRET_KEY || "").trim();
  const isTest = key.startsWith("sk_test_") || key.startsWith("rk_test_");
  const isLive = key.startsWith("sk_live_") || (key.startsWith("rk_") && !key.startsWith("rk_test_"));

  if (!isTest && !isLive) {
    throw new Error(
      "PAYSTACK_SECRET_KEY is missing or invalid. Use a server-side live restricted key (rk_...; not rk_test_) or secret key (sk_live_...), never the public pk_live_ key."
    );
  }
  if (process.env.VERCEL_ENV === "production" && isTest) {
    throw new Error("The production deployment is using a Paystack test key. Configure a live PAYSTACK_SECRET_KEY.");
  }
  return key;
}

export async function paystackRequest(path, options = {}) {
  const response = await fetch(`${PAYSTACK_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${getPaystackKey()}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.status !== true) {
    const error = new Error(payload.message || "Paystack could not complete the request.");
    error.statusCode = response.status >= 400 && response.status < 500 ? 400 : 502;
    throw error;
  }
  return payload.data;
}

function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value.toDate === "function") return value.toDate();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function transactionMetadataUid(metadata) {
  if (!metadata) return "";
  if (typeof metadata === "string") {
    try {
      metadata = JSON.parse(metadata);
    } catch {
      return "";
    }
  }
  if (metadata.firebase_uid) return String(metadata.firebase_uid);
  if (metadata.uid) return String(metadata.uid);
  const customField = Array.isArray(metadata.custom_fields)
    ? metadata.custom_fields.find((field) => field.variable_name === "firebase_uid")
    : null;
  return customField?.value ? String(customField.value) : "";
}

export async function activateVerifiedAnnualPayment(reference, transaction) {
  const db = getDb();
  const paymentRef = db.collection("payments").doc(reference);

  return db.runTransaction(async (tx) => {
    const paymentSnap = await tx.get(paymentRef);
    if (!paymentSnap.exists) throw new Error("This payment reference is not registered with Realo.");
    const payment = paymentSnap.data();
    const userRef = db.collection("users").doc(payment.uid);
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists) throw new Error("The Realo customer account could not be found.");

    if (payment.status === "success") {
      const expiry = toDate(userSnap.data().passExpiresAt);
      return {
        alreadyProcessed: true,
        passExpiresAt: expiry ? expiry.toISOString() : null,
        passActive: Boolean(expiry && expiry.getTime() > Date.now()),
      };
    }

    const registeredEmail = String(payment.email || "").trim().toLowerCase();
    const transactionEmail = String(transaction?.customer?.email || "").trim().toLowerCase();
    const metadataUid = transactionMetadataUid(transaction?.metadata);
    const valid =
      payment.purpose === "annual_pass" &&
      Number(payment.amount) === ANNUAL_PASS_AMOUNT_KOBO &&
      payment.currency === ANNUAL_PASS_CURRENCY &&
      payment.provider === "paystack" &&
      transaction?.status === "success" &&
      String(transaction?.reference || "") === reference &&
      Number(transaction?.amount) === ANNUAL_PASS_AMOUNT_KOBO &&
      transaction?.currency === ANNUAL_PASS_CURRENCY &&
      registeredEmail.length > 0 &&
      transactionEmail === registeredEmail &&
      (!metadataUid || metadataUid === payment.uid);

    if (!valid) {
      throw new Error("Paystack's verified transaction does not match this ₦10,000 Realo Annual Pass.");
    }

    const now = new Date();
    const existingExpiry = toDate(userSnap.data().passExpiresAt);
    const renewalStart = existingExpiry && existingExpiry.getTime() > now.getTime()
      ? existingExpiry
      : now;
    const expiresAt = new Date(renewalStart.getTime() + PASS_DURATION_MS);

    tx.update(userRef, {
      hasAnnualPass: true,
      passStartedAt: Timestamp.fromDate(now),
      passExpiresAt: Timestamp.fromDate(expiresAt),
      paymentRef: reference,
      paymentProvider: "paystack",
    });

    tx.update(paymentRef, {
      status: "success",
      paidAt: FieldValue.serverTimestamp(),
      paystackTransactionId: transaction.id || null,
      channel: transaction.channel || null,
      gatewayResponse: transaction.gateway_response || null,
    });

    return {
      alreadyProcessed: false,
      passExpiresAt: expiresAt.toISOString(),
      passActive: true,
    };
  });
}

export async function verifyPaystackReference(reference) {
  if (typeof reference !== "string" || !/^[a-zA-Z0-9._=-]{1,100}$/.test(reference)) {
    throw new Error("A valid Paystack payment reference is required.");
  }
  return paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`, { method: "GET" });
}

function safeCompareHex(expected, received) {
  if (!/^[a-f0-9]{128}$/i.test(String(received || ""))) return false;
  const actual = Buffer.from(received, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(expected, actual);
}

export function verifyPaystackWebhookSignature(rawBody, headers = {}) {
  const header = (name) => {
    const value = headers[name] ?? headers[name.toLowerCase()];
    return Array.isArray(value) ? value[0] : value;
  };

  const currentHeader = header("paystack-signature");
  const signingSecret = String(process.env.PAYSTACK_WEBHOOK_SECRET || "").trim();
  if (currentHeader && signingSecret.startsWith("whsec_")) {
    const parts = String(currentHeader).split(",").map((part) => part.trim());
    const timestampPart = parts.find((part) => part.startsWith("t="));
    const timestamp = timestampPart ? timestampPart.slice(2) : "";
    if (timestamp && /^\d+$/.test(timestamp)) {
      const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
      if (ageSeconds <= 300) {
        const expected = crypto.createHmac("sha512", signingSecret)
          .update(`${timestamp}.`)
          .update(rawBody)
          .digest();
        for (const part of parts.filter((entry) => entry.startsWith("v1="))) {
          const value = part.slice(3);
          const colon = value.indexOf(":");
          const signature = colon >= 0 ? value.slice(colon + 1) : value;
          if (safeCompareHex(expected, signature)) return true;
        }
      }
    }
  }

  // Compatibility for older Paystack accounts still sending X-Paystack-Signature.
  const legacyHeader = header("x-paystack-signature");
  const apiKey = String(process.env.PAYSTACK_SECRET_KEY || "").trim();
  if (legacyHeader && apiKey.startsWith("sk_")) {
    const expected = crypto.createHmac("sha512", apiKey).update(rawBody).digest();
    return safeCompareHex(expected, String(legacyHeader).trim());
  }
  return false;
}

export function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

export function methodNotAllowed(res, allowed = "POST") {
  res.setHeader("Allow", allowed);
  return res.status(405).json({ error: "Method not allowed." });
}

export function sendError(res, error) {
  const status = Number.isInteger(error.statusCode) ? error.statusCode : 400;
  return res.status(status).json({ error: error.message || "Payment request failed." });
}
