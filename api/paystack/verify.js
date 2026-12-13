import { getDb, requireUser, sendError, methodNotAllowed, verifyPaystackReference, activateVerifiedAnnualPayment } from "../../lib/payments.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return methodNotAllowed(res);
  try {
    const user = await requireUser(req);
    const reference = req.body?.reference;
    if (!reference || typeof reference !== "string") {
      return res.status(400).json({ error: "Payment reference is required." });
    }
    const db = getDb();
    const paymentSnap = await db.collection("payments").doc(reference).get();
    if (!paymentSnap.exists || paymentSnap.data().uid !== user.uid) {
      return res.status(404).json({ error: "This payment reference does not belong to your account." });
    }

    const transaction = await verifyPaystackReference(reference);
    const activation = await activateVerifiedAnnualPayment(reference, transaction);
    return res.status(200).json({ status: "success", reference, passExpiresAt: activation.passExpiresAt, passActive: activation.passActive === true });
  } catch (error) {
    console.error("Paystack verification error:", error.message);
    return sendError(res, error);
  }
}
