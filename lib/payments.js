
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

  if (!raw) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT is not configured in Vercel.");
  }

  let serviceAccount;

  try {
    serviceAccount = JSON.parse(raw);
  } catch {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT must contain the complete service-account JSON."
    );
  }

  if (serviceAccount.private_key) {
    serviceAccount.private_key =
      serviceAccount.private_key.replace(/\\n/g, "\n");
  }

  adminApp = initializeApp({
    credential: cert(serviceAccount),
    projectId: serviceAccount.project_id,
  });

  return adminApp;
}

export function getDb() {
  getAdmin();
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

  getAdmin();

  try {
    return await getAuth(getAdmin()).verifyIdToken(match[1]);
  } catch {
    const error = new Error(
      "Your session is invalid or expired. Please sign in again."
    );
    error.statusCode = 401;
    throw error;
  }
}

function getPaystackKey() {
  const key = (process.env.PAYSTACK_SECRET_KEY || "").trim();

  // Accept live secret keys and live restricted keys.
  // Reject public keys and test-mode keys.
  const isLiveSecretKey = key.startsWith("sk_live_");
  const isLiveRestrictedKey =
    key.startsWith("rk_") && !key.startsWith("rk_test_");

  if (!isLiveSecretKey && !isLiveRestrictedKey) {
    const configured = Boolean(key);
    const detectedPrefix = key
      ? key.slice(
          0,
          Math.min(
            key.indexOf("_", 3) > 0 ? key.indexOf("_", 3) + 1 : 8,
            12
          )
        )
      : "none";

    throw new Error(
      `PAYSTACK_SECRET_KEY is missing or has an unsupported key type. ` +
      `Detected prefix: ${detectedPrefix}; configured: ${configured}. ` +
      `For live payments, use a Paystack live secret key (sk_live_...) ` +
      `or live restricted key (rk_...). Do not use pk_ or test-mode keys.`
    );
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
    throw new Error(
      payload.message || "Paystack could not complete the request."
    );
  }

  return payload.data;
}

export async function activateVerifiedAnnualPayment(reference, transaction) {
  const db = getDb();
  const paymentRef = db.collection("payments").doc(reference);

  return db.runTransaction(async (tx) => {
    const paymentSnap = await tx.get(paymentRef);

    if (!paymentSnap.exists) {
      throw new Error("Payment reference is not registered.");
    }

    const payment = paymentSnap.data();

    if (payment.status === "success") {
      const userSnap = await tx.get(
        db.collection("users").doc(payment.uid)
      );

      const expiry = userSnap.exists
        ? userSnap.data().passExpiresAt
        : null;

      const expiryDate = expiry?.toDate?.() || null;

      return {
        alreadyProcessed: true,
        passExpiresAt: expiryDate?.toISOString?.() || null,
        passActive: Boolean(
          expiryDate && expiryDate.getTime() > Date.now()
        ),
      };
    }

    if (
      payment.purpose !== "annual_pass" ||
      payment.amount !== ANNUAL_AMOUNT_KOBO ||
      payment.currency !== ANNUAL_CURRENCY ||
      transaction.status !== "success" ||
      transaction.reference !== reference ||
      transaction.amount !== ANNUAL_AMOUNT_KOBO ||
      transaction.currency !== ANNUAL_CURRENCY ||
      String(transaction.customer?.email || "").toLowerCase() !==
        String(payment.email || "").toLowerCase()
    ) {
      throw new Error(
        "The transaction details do not match the registered Annual Pass payment."
      );
    }

    const userRef = db.collection("users").doc(payment.uid);
    const userSnap = await tx.get(userRef);

    if (!userSnap.exists) {
      throw new Error("The customer account could not be found.");
    }

    const startedAt = new Date();
    const expiresAt = new Date(
      startedAt.getTime() + PASS_DURATION_MS
    );

    tx.update(userRef, {
      hasAnnualPass: true,
      passStartedAt: Timestamp.fromDate(startedAt),
      passExpiresAt: Timestamp.fromDate(expiresAt),
      paymentRef: reference,
      paymentProvider: "paystack",
    });

    tx.update(paymentRef, {
      status: "success",
      paidAt: FieldValue.serverTimestamp(),
      paystackTransactionId: transaction.id || null,
      channel: transaction.channel || null,
    });

    return {
      alreadyProcessed: false,
      passExpiresAt: expiresAt.toISOString(),
      passActive: true,
    };
  });
}

export async function verifyPaystackReference(reference) {
  if (
    !reference ||
    typeof reference !== "string" ||
    reference.length > 100
  ) {
    throw new Error("A valid payment reference is required.");
  }

  return paystackRequest(
    `/transaction/verify/${encodeURIComponent(reference)}`,
    { method: "GET" }
  );
}

export function verifyPaystackWebhookSignature(rawBody, header) {
  const secret = process.env.PAYSTACK_WEBHOOK_SECRET;

  if (!secret || !secret.startsWith("whsec_") || !header) {
    return false;
  }

  const parts = header.split(",").map((part) => part.trim());

  const timestampPart = parts.find((part) => part.startsWith("t="));
  const timestamp = timestampPart?.slice(2);

  if (!timestamp || !/^\d+$/.test(timestamp)) {
    return false;
  }

  const age = Math.abs(
    Math.floor(Date.now() / 1000) - Number(timestamp)
  );

  if (age > 300) return false;

  const expected = crypto
    .createHmac("sha512", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  const signatures = parts
    .filter((part) => part.startsWith("v1="))
    .map((part) => part.slice(3).split(":").pop());

  return signatures.some((signature) => {
    if (!signature || !/^[a-f0-9]{128}$/i.test(signature)) {
      return false;
    }

    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(signature, "hex");

    return (
      a.length === b.length &&
      crypto.timingSafeEqual(a, b)
    );
  });
}

export function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];

    req.on("data", (chunk) => {
      chunks.push(
        Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      );
    });

    req.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    req.on("error", reject);
  });
}

export function methodNotAllowed(res, allowed = "POST") {
  res.setHeader("Allow", allowed);

  return res.status(405).json({
    error: "Method not allowed.",
  });
}

export function sendError(res, error) {
  const status = Number.isInteger(error.statusCode)
    ? error.statusCode
    : 400;

  return res.status(status).json({
    error: error.message || "Payment request failed.",
  });
}
