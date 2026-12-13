REALO — PAYSTACK LIVE INTEGRATION

FILES IN THIS PACKAGE
- src/RealoSimulator.jsx       Complete replacement React app component
- package.json                Complete replacement root package manifest
- api/paystack/initialize.js   Creates a server-priced NGN Annual Pass checkout
- api/paystack/verify.js       Verifies payment for the signed-in Firebase user
- api/paystack/webhook.js      Verifies Paystack webhook signature and rechecks payment
- lib/payments.js              Shared Firebase Admin + Paystack logic
- firestore.rules              Firestore rules protecting membership fields

FIXED PRODUCT CONFIGURATION
- Product: Realo Annual Pass
- Amount: NGN 15,000 (1,500,000 kobo)
- Duration: 365 days from confirmed payment
- Payment channels requested: card, bank_transfer, USSD
- Currency selector: NGN only; Stripe/international currency options are removed from the paywall

VERCEL PRODUCTION ENVIRONMENT VARIABLES
1. PAYSTACK_SECRET_KEY = your Paystack LIVE restricted key beginning rk_live_
   Required Paystack permission: Transactions: Write.
2. PAYSTACK_WEBHOOK_SECRET = your LIVE webhook signing secret beginning whsec_.
3. FIREBASE_SERVICE_ACCOUNT = the complete Firebase Admin service-account JSON as one environment variable value.

Never add any of these secrets to GitHub or frontend source code. If any secret was exposed, revoke/rotate it in the relevant dashboard.

PAYSTACK LIVE WEBHOOK
Set the webhook URL in Paystack Live Mode to:
https://realo-sage.vercel.app/api/paystack/webhook
Subscribe to charge.success.

FIRESTORE RULES WARNING
The supplied rules preserve signed-in users' read and normal update access to their own /users/{uid} document, while preventing client updates to hasAnnualPass, passStartedAt, passExpiresAt, paymentRef and paymentProvider. Client access to /payments is denied.
The final catch-all denies every other collection. The inspected RealoSimulator.jsx uses the users document for its cloud profile/progress. If your deployed app uses any additional Firestore collections, add their specific rules before publishing these rules. Do not replace existing rules until you've confirmed this.

INSTALL / DEPLOY
1. In GitHub repository root, create api/paystack/ and add the three endpoint files.
2. In repository root, create lib/ and add payments.js.
3. Replace src/RealoSimulator.jsx with the included complete file.
4. Replace root package.json with the included package.json.
5. Commit to main and wait for the Vercel deployment to finish.
6. Add/confirm the three Production environment variables above, then redeploy if any variable was changed.
7. Add the Paystack webhook URL in Paystack Live Mode.
8. Test the checkout and verify that a successful ₦15,000 transaction activates hasAnnualPass with a one-year expiry.

SECURITY BEHAVIOUR
- Frontend sends the signed-in user's Firebase ID token.
- Server derives UID/email from the verified token; it does not trust a client-supplied amount or UID.
- Server always initializes exactly NGN 1,500,000 kobo.
- Server checks reference, amount, currency, email and success status against Paystack before granting the pass.
- Payment records are stored in /payments and are not client-readable/writable.
- Webhook signature is checked against the raw request body and the live webhook signing secret, with a 5-minute timestamp window.
- Activation is idempotent per Paystack reference.
