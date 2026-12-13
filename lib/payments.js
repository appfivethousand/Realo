import crypto from "node:crypto";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp, FieldValue } from "firebase-admin/firestore";

const PAYSTACK_API = "https://api.paystack.co";
const ANNUAL_AMOUNT_KOBO = 1500000;
const ANNUAL_CURRENCY = "NGN";
const PASS_DURATION_MS = 365 * 24 * 60 * 60 * 1000;

let adminApp;

export function getAdmin() {
  if (adminApp) return adminApp;
  if (getApps().length) {
    adminApp = getApps()[0];
    return adminApp;
  }

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is not configured in Vercel.");

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(raw);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT must contain the complete service-account JSON.");
  }

  if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT is missing required service-account fields.");
  }

  serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");
  adminApp = initializeApp({
    credential: cert(serviceAccount),
    projectId: serviceAccount.project_id,
  });
  return adminApp;
}

export function getDb() {
  return getFirestore(getAdmin());
}

export async function requireUser(req) {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    const error = new Error("Sign in is required.");
    error.statusCode = 401;
    throw error;
  }

  try {
    return await getAuth(getAdmin()).verifyIdToken(match[1]);
  } catch {
    const error = new Error("Your session is invalid or expired. Please sign in again.");
    error.statusCode = 401;
    throw error;
  }
}

function getPaystackKey() {
  const key = (process.env.PAYSTACK_SECRET_KEY || "").trim();
  const liveSecret = key.startsWith("sk_live_");
  const testSecret = key.startsWith("sk_test_");
  const liveRestricted = key.startsWith("rk_") && !key.startsWith("rk_test_");
  const testRestricted = key.startsWith("rk_test_");

  if (!(liveSecret || testSecret || liveRestricted || testRestricted)) {
    const prefix = key
      ? key.slice(0, Math.min(key.indexOf("_", 3) > 0 ? key.indexOf("_", 3) + 1 : 8, 12))
      : "none";
    throw new Error(
      "PAYSTACK_SECRET_KEY is missing or invalid (detected prefix: " + prefix +
      "). Configure a Paystack secret key (sk_live_/sk_test_) or restricted key (rk_/rk_test_); never use a public pk_ key."
    );
  }

  if (process.env.VERCEL_ENV === "production" && (testSecret || testRestricted)) {
    throw new Error("This is the production deployment, but PAYSTACK_SECRET_KEY is a test-mode key. Configure your live Paystack key.");
  }
  return key;
}

export async function paystackRequest(path, options = {}) {
  const response = await fetch(PAYSTACK_API + path, {
    ...options,
    headers: {
      Authorization: "Bearer " + getPaystackKey(),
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

export async function activateVerifiedAnnualPayment(reference, transaction) {
  const db = getDb();
  const paymentRef = db.collection("payments").doc(reference);

  return db.runTransaction(async (tx) => {
    const paymentSnap = await tx.get(paymentRef);
    if (!paymentSnap.exists) throw new Error("Payment reference is not registered.");
    const payment = paymentSnap.data();

    if (payment.status === "success") {
      const userRef = db.collection("users").doc(payment.uid);
      const userSnap = await tx.get(userRef);
      const expiry = userSnap.exists ? toDate(userSnap.data().passExpiresAt) : null;
      return {
        alreadyProcessed: true,
        passExpiresAt: expiry ? expiry.toISOString() : null,
        passActive: Boolean(expiry && expiry.getTime() > Date.now()),
      };
    }

    const transactionEmail = String(transaction?.customer?.email || "").trim().toLowerCase();
    const registeredEmail = String(payment.email || "").trim().toLowerCase();
    const valid =
      payment.purpose === "annual_pass" &&
      Number(payment.amount) === ANNUAL_AMOUNT_KOBO &&
      payment.currency === ANNUAL_CURRENCY &&
      transaction?.status === "success" &&
      transaction?.reference === reference &&
      Number(transaction?.amount) === ANNUAL_AMOUNT_KOBO &&
      transaction?.currency === ANNUAL_CURRENCY &&
      transactionEmail === registeredEmail;

    if (!valid) {
      throw new Error("The verified transaction does not match this registered ₦15,000 Annual Pass payment.");
    }

    const userRef = db.collection("users").doc(payment.uid);
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists) throw new Error("The customer account could not be found.");

    const now = new Date();
    const existingExpiry = toDate(userSnap.data().passExpiresAt);
    // Renewals made before expiry add 365 days instead of shortening the current pass.
    const start = existingExpiry && existingExpiry.getTime() > now.getTime() ? existingExpiry : now;
    const expiresAt = new Date(start.getTime() + PASS_DURATION_MS);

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
  if (!reference || typeof reference !== "string" || reference.length > 100) {
    throw new Error("A valid payment reference is required.");
  }
  return paystackRequest("/transaction/verify/" + encodeURIComponent(reference), { method: "GET" });
}

function safeCompareHex(expected, received) {
  if (!/^[a-f0-9]{128}$/i.test(received || "")) return false;
  const actual = Buffer.from(received, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(expected, actual);
}

export function verifyPaystackWebhookSignature(rawBody, headers = {}) {
  const headerValue = (name) => {
    const value = headers[name] ?? headers[name.toLowerCase()];
    return Array.isArray(value) ? value[0] : value;
  };

  // Current Paystack signing-secret format.
  const signatureHeader = headerValue("paystack-signature");
  const signingSecret = (process.env.PAYSTACK_WEBHOOK_SECRET || "").trim();
  if (signatureHeader && signingSecret.startsWith("whsec_")) {
    const parts = String(signatureHeader).split(",").map((part) => part.trim());
    const timestampPart = parts.find((part) => part.startsWith("t="));
    const timestamp = timestampPart ? timestampPart.slice(2) : "";
    if (timestamp && /^\d+$/.test(timestamp)) {
      const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
      if (age <= 300) {
        const expected = crypto.createHmac("sha512", signingSecret)
          .update(timestamp + ".")
          .update(rawBody)
          .digest();
        for (const part of parts.filter((item) => item.startsWith("v1="))) {
          const value = part.slice(3);
          const colon = value.indexOf(":");
          const signature = colon >= 0 ? value.slice(colon + 1) : value;
          if (safeCompareHex(expected, signature)) return true;
        }
      }
    }
  }

  // Legacy Paystack signature, retained for endpoints not yet migrated.
  const legacyHeader = headerValue("x-paystack-signature");
  const apiKey = (process.env.PAYSTACK_SECRET_KEY || "").trim();
  if (legacyHeader && apiKey && !apiKey.startsWith("rk_")) {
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
