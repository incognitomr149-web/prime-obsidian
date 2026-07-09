# Stripe Setup · OBSIDIAN

Stripe handles international card payments. OBSIDIAN's checkout flow creates a
`PaymentIntent` on the server, the customer confirms payment on the client, and
a webhook finalises the order. All of this degrades gracefully — if Stripe is
not configured, checkout still creates an order in `UNPAID` state and shows a
clear "payment provider not configured" notice.

## 1. Create a Stripe account

1. Sign up at <https://dashboard.stripe.com/register>.
2. From the dashboard, open **Developers → API keys**.
3. Copy the **Publishable key** (`pk_test_…`) and **Secret key** (`sk_test_…`).

## 2. Configure the webhook endpoint

1. Open **Developers → Webhooks → Add endpoint**.
2. **Endpoint URL**: `https://<your-domain>/api/payments/stripe/webhook`
   - Local dev: use the Stripe CLI (below).
3. **Events to send** (select at minimum):
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `charge.refunded`
4. After creating, click the endpoint → **Signing secret** → copy `whsec_…`.

### Local dev with Stripe CLI

```bash
brew install stripe/stripe-cli/stripe   # macOS
# or: https://github.com/stripe/stripe-cli/releases

stripe login
stripe listen --forward-to http://localhost:3000/api/payments/stripe/webhook
# Prints: > Ready! Your webhook signing secret is whsec_xxxxxxxx
```

Put that `whsec_…` value into `STRIPE_WEBHOOK_SECRET`.

## 3. Environment variables

In `.env` (copy from `.env.example`):

```bash
STRIPE_SECRET_KEY="sk_test_xxxxxxxxxxxxx"
STRIPE_PUBLISHABLE_KEY="pk_test_xxxxxxxxxxxxx"
STRIPE_WEBHOOK_SECRET="whsec_xxxxxxxxxxxxx"
STRIPE_CURRENCY="usd"
```

All four must be set to real Stripe values (not the `placeholder` defaults) for
`isStripeConfigured()` to return `true`.

## 4. Test cards

| Brand              | Number              | Expected behaviour              |
| ------------------ | ------------------- | ------------------------------- |
| Visa               | `4242 4242 4242 4242` | Succeeds                       |
| Visa (debit)       | `4000 0566 5566 5556` | Succeeds                       |
| Generic decline    | `4000 0000 0000 0002` | `card_declined`                |
| Insufficient funds | `4000 0000 0000 9995` | `card_declined` (insufficient) |
| 3-D Secure         | `4000 0027 6000 3184` | Requires authentication       |

Use any future expiry date and any CVC.

## 5. Architecture notes

- `src/lib/services/stripe.ts` — lazy-initialised Stripe client.
  - `createPaymentIntent({ amount, currency, metadata })` — amount in major
    units (dollars), converted to minor units (cents) internally.
  - `constructEvent(payload, signature)` — verifies the webhook signature.
  - `retrievePaymentIntent(id)` — server-side status check.
- `PaymentNotConfiguredError` is thrown when Stripe env is missing. The
  checkout API (Subagent C) catches this and falls back to the placeholder
  "mark as paid (demo)" flow so the order lifecycle is still demonstrable.
- Webhook route must read the **raw** request body — Next.js 16 requires
  `export const runtime = "nodejs"` and to consume `await req.text()` (not
  `.json()`) before passing to `constructEvent`.

## 6. Going live

1. Switch keys from `sk_test_…` / `pk_test_…` to `sk_live_…` / `pk_live_…`.
2. Update the webhook endpoint URL to your production domain and replace the
   signing secret.
3. Enable **Settings → Account → Card payments → 3-D Secure** as required by
   SCA for European customers.
4. Verify the webhook reaches the production URL via the Stripe dashboard
   "Send test webhook" button.
