import crypto from "node:crypto";
import {
  getDb,
  requireUser,
  sendError,
  methodNotAllowed,
  paystackRequest,
} from "../../lib/payments.js";

const AMOUNT_KOBO = 1500000;
const CURRENCY = "NGN";
const DEFAULT_CALLBACK = "https://realo-sage.vercel.app/?paystack=verify";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return methodNotAllowed(res);

  let paymentRef;
  try {
    const user = await requireUser(req);
    if (!user.email || !user.email.includes("@")) {
      return res.status(400).json({ error: "Your account needs a valid email address." });
    }

    const reference = "realo-" + user.uid.slice(0, 8) + "-" + Date.now() + "-" + crypto.randomBytes(6).toString("hex");
    paymentRef = getDb().collection("payments").doc(reference);

    await paymentRef.create({
      uid: user.uid,
      email: user.email,
      purpose: "annual_pass",
      amount: AMOUNT_KOBO,
      currency: CURRENCY,
      status: "pending",
      provider: "paystack",
      reference,
      createdAt: new Date(),
    });

    const callbackUrl = (process.env.PAYSTACK_CALLBACK_URL || DEFAULT_CALLBACK).trim();
    const checkout = await paystackRequest("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email: user.email,
        amount: AMOUNT_KOBO,
        currency: CURRENCY,
        reference,
        callback_url: callbackUrl,
        channels: ["card", "bank_transfer", "ussd"],
        metadata: {
          uid: user.uid,
          purpose: "realo_annual_pass",
          custom_fields: [
            { display_name: "Product", variable_name: "product", value: "Realo Annual Pass" },
            { display_name: "Firebase User", variable_name: "firebase_uid", value: user.uid },
          ],
        },
      }),
    });

    if (!checkout?.authorization_url) throw new Error("Paystack did not return a checkout URL.");
    await paymentRef.update({
      accessCode: checkout.access_code || null,
      initializedAt: new Date(),
    });

    return res.status(200).json({
      authorization_url: checkout.authorization_url,
      reference,
    });
  } catch (error) {
    if (paymentRef) {
      await paymentRef.update({
        status: "initialization_failed",
        initializationError: String(error.message || "Initialization failed").slice(0, 300),
        initializationFailedAt: new Date(),
      }).catch(() => {});
    }
    console.error("Paystack initialize error:", error.message);
    return sendError(res, error);
  }
}
