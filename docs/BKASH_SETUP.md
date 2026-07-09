# bKash Setup · OBSIDIAN

bKash handles Bangladesh-mobile-wallet payments via the **Tokenized Checkout**
flow. The server grants a token, creates a payment, redirects the customer to
bKash, then executes the payment on callback.

> The OBSIDIAN codebase targets **v1.2.0-beta** of the tokenized checkout API.

## 1. Create a bKash merchant account

1. Apply for a sandbox account at <https://developer.bka.sh>.
2. Once approved, sign in to the sandbox dashboard.
3. Create a new app under **Apps → Tokenized Checkout**.
4. Copy the **App Key**, **App Secret**, **Username**, and **Password**.

For production, contact bKash merchant support to graduate from sandbox to live.

## 2. Environment variables

In `.env` (copy from `.env.example`):

```bash
BKASH_BASE_URL="https://tokenized.sandbox.bka.sh/v1.2.0-beta"
BKASH_APP_KEY="your_app_key_here"
BKASH_APP_SECRET="your_app_secret_here"
BKASH_USERNAME="your_username_here"
BKASH_PASSWORD="your_password_here"
BKASH_CALLBACK_URL="http://localhost:3000/api/payments/bkash/callback"
```

- For production, replace `BASE_URL` with
  `https://tokenized.pay.bka.sh/v1.2.0-beta`.
- `BKASH_CALLBACK_URL` must be a publicly reachable HTTPS URL. After bKash
  approves the payment on their hosted page, the customer is redirected here
  with `paymentID` in the query string. In production, set this to
  `https://<your-domain>/api/payments/bkash/callback`.

All four `APP_KEY` / `APP_SECRET` / `USERNAME` / `PASSWORD` must be real (not
the `placeholder_*` defaults) for `isBkashConfigured()` to return `true`.

## 3. Flow overview

```
grantToken  (POST /tokenized/checkout/token/grant)
   │
   │  cached until near expiry (auto-refresh on 401)
   ▼
createPayment (POST /tokenized/checkout/create)
   │   returns paymentID + bkashURL
   ▼
[customer redirected to bkashURL — approves on bKash app/web]
   │
   ▼
callback     (GET /api/payments/bkash/callback?paymentID=…&status=…)
   │   server reads paymentID from query
   ▼
executePayment (POST /tokenized/checkout/execute)
   │   captures funds; returns trxID
   ▼
queryPayment (POST /tokenized/checkout/payment/status)
       final verification — record transaction in DB
```

## 4. Architecture notes

- `src/lib/services/bkash.ts` — tokenized checkout client.
  - `grantToken()` — basic-auth + app_key/secret; caches the `id_token` with
    expiry. Auto-refreshes on 401.
  - `createPayment({ amount, orderId, callbackUrl? })` — creates the payment
    request; returns the redirect URL.
  - `executePayment(paymentID)` — captures funds after customer returns.
  - `queryPayment(paymentID)` — verifies final status.
- `PaymentNotConfiguredError` (re-used from `stripe.ts`) is thrown when bKash
  env is missing. The checkout API (Subagent C) catches this and falls back to
  the placeholder "mark as paid (demo)" flow.
- Amount is always passed as a string (e.g. `"1299.00"`) — bKash requires 2dp.
- Currency is `BDT`.

## 5. Sandbox test numbers

Use any of the sandbox test MSISDNs provided in the bKash developer dashboard
under **Sandbox → Test Numbers**. Default test pin is `12121` and OTP `123456`
(unless your sandbox dashboard says otherwise).

## 6. Going live

1. Apply for production access at <https://developer.bka.sh>.
2. Replace `BKASH_BASE_URL` with the production host.
3. Replace sandbox credentials with production credentials.
4. Ensure `BKASH_CALLBACK_URL` is HTTPS and publicly reachable.
5. Whitelist your production server IP in the bKash merchant portal if
   required.
