# Resend Setup · OBSIDIAN

Resend sends transactional emails: verification, password reset, order
confirmation, welcome, and concierge contact forwarding. The service is
resilient — when Resend is not configured, every `send*` function logs to
`console` and returns `{ success: true, dev: true }` so the rest of the app
keeps working.

## 1. Create a Resend account

1. Sign up at <https://resend.com>.
2. From the dashboard → **API Keys → Create API Key**.
3. Copy the `re_…` key.

## 2. Verify your sending domain

1. Go to **Domains → Add Domain**.
2. Enter your domain (e.g. `obsidian.example.com`).
3. Add the DNS records Resend shows you (SPF, DKIM, DMARC).
4. Wait for the domain status to become **Verified**.

> For quick local dev without a verified domain, Resend allows sending from
> `onboarding@resend.dev` to your account's verified email only. Use this
> only for testing — production requires a verified domain.

## 3. Environment variables

In `.env` (copy from `.env.example`):

```bash
RESEND_API_KEY="re_xxxxxxxxxxxxxxxxxxxxxxxx"
RESEND_FROM_EMAIL="OBSIDIAN <no-reply@obsidian.example.com>"
RESEND_REPLY_TO="concierge@obsidian.example.com"
```

`RESEND_API_KEY` must be a real key (not the `re_dev_placeholder_key` default)
for `isResendConfigured()` to return `true`.

- `RESEND_FROM_EMAIL` — the From header. The domain part must be verified.
- `RESEND_REPLY_TO` — where customer replies go. Also used as the concierge
  inbox by the contact form.

## 4. Templates

All email HTML templates live in `src/lib/services/email.ts`. They use the
OBSIDIAN luxury design system:

- **Header**: dark `obs-deep` → `obs-night` → `obs-plum` gradient with the
  OBSIDIAN wordmark and gold eyebrow.
- **Body**: white card with eyebrow + headline + body copy + CTA button.
- **Button**: blue→purple→pink gradient pill.
- **Footer**: dark `obs-deep` band with concierge contact + copyright.

Available functions:

| Function                  | Purpose                              |
| ------------------------- | ------------------------------------ |
| `sendVerificationEmail`   | Email verification link              |
| `sendPasswordResetEmail`  | Password reset link                  |
| `sendOrderConfirmation`   | Order summary with line items        |
| `sendWelcomeEmail`        | Post-registration welcome            |
| `sendConciergeEmail`      | Forward contact form to concierge    |

## 5. Testing in dev

With placeholder env, every email send is logged:

```
[email:dev] would send: { to: 'user@example.com', subject: 'Verify your OBSIDIAN email', replyTo: 'concierge@obsidian.example.com' }
```

This is intentional — auth flows (Subagent A) and contact flow (Subagent B/E)
should call the email service unconditionally. The service degrades
gracefully.

## 6. Going live

1. Set `RESEND_API_KEY` to a production key (no domain restrictions).
2. Set `RESEND_FROM_EMAIL` to an address on your verified domain.
3. Monitor delivery in the Resend dashboard → **Logs**.
4. For high volume, request a dedicated IP from Resend support.
5. Set up webhook forwarding to track bounces/complaints (optional —
   Subagent E can add `/api/webhooks/resend` if needed).
