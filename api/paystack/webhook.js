import { getDb, sendError, methodNotAllowed, readRawBody, verifyPaystackWebhookSignature, verifyPaystackReference, activateVerifiedAnnualPayment } from "../../lib/payments.js";

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return methodNotAllowed(res);
  try {
    const rawBody = await readRawBody(req);
    const signature = req.headers["paystack-signature"];
    if (!verifyPaystackWebhookSignature(rawBody.toString("utf8"), signature)) {
      return res.status(401).json({ error: "Invalid Paystack webhook signature." });
    }

    const event = JSON.parse(rawBody.toString("utf8"));
    if (event.event === "charge.success" && event.data?.reference) {
      const reference = event.data.reference;
      const paymentSnap = await getDb().collection("payments").doc(reference).get();
      if (paymentSnap.exists && paymentSnap.data().purpose === "annual_pass") {
        // Verify directly with Paystack before granting membership; never trust webhook payload alone.
        const transaction = await verifyPaystackReference(reference);
        await activateVerifiedAnnualPayment(reference, transaction);
      }
    }
    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("Paystack webhook error:", error.message);
    return sendError(res, error);
  }
}
