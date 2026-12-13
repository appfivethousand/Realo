import {
  getDb,
  requireUser,
  sendError,
  methodNotAllowed,
  verifyPaystackReference,
  activateVerifiedAnnualPayment,
} from "../../lib/payments.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return methodNotAllowed(res);

  try {
    const user = await requireUser(req);
    const reference = req.body?.reference;
    if (!reference || typeof reference !== "string" || reference.length > 100) {
      return res.status(400).json({ error: "A valid payment reference is required." });
    }

    const paymentSnap = await getDb().collection("payments").doc(reference).get();
    if (!paymentSnap.exists || paymentSnap.data().uid !== user.uid) {
      return res.status(404).json({ error: "This payment reference does not belong to your account." });
    }

    const payment = paymentSnap.data();
    if (payment.purpose !== "annual_pass" || payment.amount !== 1500000 || payment.currency !== "NGN") {
      return res.status(400).json({ error: "This reference is not a valid Realo Annual Pass payment." });
    }

    const transaction = await verifyPaystackReference(reference);
    const activation = await activateVerifiedAnnualPayment(reference, transaction);

    return res.status(200).json({
      status: "success",
      reference,
      passExpiresAt: activation.passExpiresAt,
      passActive: activation.passActive === true,
      alreadyProcessed: activation.alreadyProcessed === true,
    });
  } catch (error) {
    console.error("Paystack verification error:", error.message);
    return sendError(res, error);
  }
}
