import crypto from "node:crypto";
import {
  ANNUAL_PASS_AMOUNT_KOBO,
  ANNUAL_PASS_CURRENCY,
  getDb,
  methodNotAllowed,
  paystackRequest,
  requireUser,
  sendError,
} from "../../lib/payments.js";

const DEFAULT_CALLBACK_URL = "https://realo-sage.vercel.app/?paystack=verify";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return methodNotAllowed(res);

  let paymentRef;
  try {
    const user = await requireUser(req);
    if (!user.email || !String(user.email).includes("@")) {
      return res.status(400).json({ error: "Your Realo account needs a valid email address." });
    }

    const reference = `realo-${user.uid.slice(0, 8)}-${Date.now()}-${crypto.randomBytes(8).toString("hex")}`;
    paymentRef = getDb().collection("payments").doc(reference);
    await paymentRef.create({
      uid: user.uid,
      email: user.email,
      purpose: "annual_pass",
      amount: ANNUAL_PASS_AMOUNT_KOBO,
      currency: ANNUAL_PASS_CURRENCY,
      provider: "paystack",
      reference,
      status: "pending",
      createdAt: new Date(),
    });

    const callbackUrl = String(process.env.PAYSTACK_CALLBACK_URL || DEFAULT_CALLBACK_URL).trim();
    const checkout = await paystackRequest("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email: user.email,
        amount: ANNUAL_PASS_AMOUNT_KOBO,
        currency: ANNUAL_PASS_CURRENCY,
        reference,
        callback_url: callbackUrl,
        channels: ["card", "bank_transfer", "ussd"],
        metadata: {
          uid: user.uid,
          firebase_uid: user.uid,
          purpose: "realo_annual_pass",
          custom_fields: [
            { display_name: "Product", variable_name: "product", value: "Realo Annual Pass" },
            { display_name: "Firebase User", variable_name: "firebase_uid", value: user.uid },
          ],
        },
      }),
    });

    if (!checkout?.authorization_url) {
      throw new Error("Paystack did not return a checkout URL. Please try again.");
    }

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
    console.error("Realo Paystack initialize error:", error.message);
    return sendError(res, error);
  }
}
