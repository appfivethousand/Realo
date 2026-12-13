import {
  getDb,
  sendError,
  methodNotAllowed,
  readRawBody,
  verifyPaystackWebhookSignature,
  verifyPaystackReference,
  activateVerifiedAnnualPayment,
} from "../../lib/payments.js";

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return methodNotAllowed(res);

  try {
    const rawBody = await readRawBody(req);
    if (!verifyPaystackWebhookSignature(rawBody, req.headers)) {
      console.warn("Rejected Paystack webhook: signature verification failed.");
      return res.status(401).json({ error: "Invalid Paystack webhook signature." });
    }

    let event;
    try {
      event = JSON.parse(rawBody.toString("utf8"));
    } catch {
      return res.status(400).json({ error: "Invalid webhook JSON." });
    }

    // Acknowledge valid pings and events this app does not use.
    if (event.event !== "charge.success" || !event.data?.reference) {
      return res.status(200).json({ received: true, ignored: true });
    }

    const reference = String(event.data.reference);
    const paymentSnap = await getDb().collection("payments").doc(reference).get();

    // A genuine but unrelated event should not be retried.
    if (!paymentSnap.exists || paymentSnap.data().purpose !== "annual_pass") {
      return res.status(200).json({ received: true, ignored: true });
    }

    // Never grant membership from webhook data alone; verify directly with Paystack.
    const transaction = await verifyPaystackReference(reference);
    await activateVerifiedAnnualPayment(reference, transaction);

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("Paystack webhook processing error:", error.message);
    return sendError(res, error);
  }
}
