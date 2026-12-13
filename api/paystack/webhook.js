import {
  activateVerifiedAnnualPayment,
  getDb,
  methodNotAllowed,
  readRawBody,
  sendError,
  verifyPaystackReference,
  verifyPaystackWebhookSignature,
} from "../../lib/payments.js";

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return methodNotAllowed(res);

  try {
    const rawBody = await readRawBody(req);
    if (!verifyPaystackWebhookSignature(rawBody, req.headers)) {
      console.warn("Rejected Realo Paystack webhook: signature verification failed.");
      return res.status(401).json({ error: "Invalid Paystack webhook signature." });
    }

    let event;
    try {
      event = JSON.parse(rawBody.toString("utf8"));
    } catch {
      return res.status(400).json({ error: "Invalid webhook JSON." });
    }

    if (event.event !== "charge.success" || !event.data?.reference) {
      return res.status(200).json({ received: true, ignored: true });
    }

    const reference = String(event.data.reference);
    const paymentSnap = await getDb().collection("payments").doc(reference).get();
    if (!paymentSnap.exists || paymentSnap.data().purpose !== "annual_pass") {
      return res.status(200).json({ received: true, ignored: true });
    }

    // A signed webhook is only a notification. Re-query Paystack before granting access.
    const transaction = await verifyPaystackReference(reference);
    await activateVerifiedAnnualPayment(reference, transaction);

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("Realo Paystack webhook processing error:", error.message);
    return sendError(res, error);
  }
}
