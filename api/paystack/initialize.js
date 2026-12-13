import crypto from "node:crypto";
import { getDb, requireUser, sendError, methodNotAllowed, paystackRequest } from "../../lib/payments.js";

const AMOUNT_KOBO = 1500000;
const CURRENCY = "NGN";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return methodNotAllowed(res);
  try {
    const user = await requireUser(req);
    if (!user.email) return res.status(400).json({ error: "Your account needs a valid email address." });
    const reference = `realo-${user.uid.slice(0, 8)}-${Date.now()}-${crypto.randomBytes(5).toString("hex")}`;
    const callbackUrl = "https://realo-sage.vercel.app/?paystack=verify";

    const db = getDb();
    await db.collection("payments").doc(reference).create({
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
    await db.collection("payments").doc(reference).update({ accessCode: checkout.access_code || null });
    return res.status(200).json({ authorization_url: checkout.authorization_url, reference });
  } catch (error) {
    console.error("Paystack initialize error:", error.message);
    return sendError(res, error);
  }
}
