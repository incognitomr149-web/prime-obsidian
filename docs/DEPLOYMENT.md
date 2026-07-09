# Deployment · OBSIDIAN

This guide covers deploying OBSIDIAN to Vercel (recommended) and
self-managed Node.js hosts.

## 1. Prerequisites

- A Vercel account (<https://vercel.com>).
- A GitHub/GitLab/Bitbucket repo containing the project.
- A PostgreSQL database (recommended for production). Options:
  - Vercel Postgres
  - Neon (<https://neon.tech>) — free tier
  - Supabase (<https://supabase.com>) — free tier
- API keys for: Stripe, bKash (if serving Bangladesh), Cloudinary, Resend.

> SQLite is fine for development (`DATABASE_URL="file:./dev.db"`) but
> **must** be replaced with PostgreSQL for production. Vercel's serverless
> filesystem is read-only after deployment — SQLite will not work.

## 2. Database switch (SQLite → PostgreSQL)

1. In `prisma/schema.prisma`, change the datasource:

   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```

2. Set `DATABASE_URL` to your Postgres connection string (with pooler URL if
   using Neon/Supabase).
3. Run `bun run db:push` (or `bun run db:migrate` for controlled migrations).
4. Re-seed: `bun run scripts/seed.ts` (or `bun run db:seed` if defined).

## 3. Environment variables

In your Vercel project → **Settings → Environment Variables**, set every
variable from `.env.example` with production values:

```bash
NODE_ENV=production
APP_NAME="OBSIDIAN"
APP_URL="https://your-domain.com"
PORT=3000

DATABASE_URL="postgresql://user:pass@host/db?sslmode=require"

JWT_SECRET="<64-char-random-hex>"
JWT_REFRESH_SECRET="<different-64-char-random-hex>"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"
COOKIE_DOMAIN="your-domain.com"
COOKIE_SECURE="true"

BCRYPT_SALT_ROUNDS="12"

RESEND_API_KEY="re_live_xxxxx"
RESEND_FROM_EMAIL="OBSIDIAN <no-reply@your-domain.com>"
RESEND_REPLY_TO="concierge@your-domain.com"

STRIPE_SECRET_KEY="sk_live_xxxxx"
STRIPE_PUBLISHABLE_KEY="pk_live_xxxxx"
STRIPE_WEBHOOK_SECRET="whsec_xxxxx"
STRIPE_CURRENCY="usd"

BKASH_BASE_URL="https://tokenized.pay.bka.sh/v1.2.0-beta"
BKASH_APP_KEY="prod_app_key"
BKASH_APP_SECRET="prod_app_secret"
BKASH_USERNAME="prod_username"
BKASH_PASSWORD="prod_password"
BKASH_CALLBACK_URL="https://your-domain.com/api/payments/bkash/callback"

CLOUDINARY_CLOUD_NAME="your_cloud"
CLOUDINARY_API_KEY="your_key"
CLOUDINARY_API_SECRET="your_secret"
CLOUDINARY_UPLOAD_FOLDER="obsidian"

RATE_LIMIT_MAX="100"
RATE_LIMIT_WINDOW_MS="900000"
```

Generate strong secrets with:

```bash
openssl rand -hex 32  # for JWT_SECRET
openssl rand -hex 32  # for JWT_REFRESH_SECRET
```

## 4. Build & deploy

### Vercel (recommended)

1. Push your code to GitHub.
2. In Vercel → **Add New → Project** → import the repo.
3. Framework preset: **Next.js** (auto-detected).
4. Build command: `next build` (default).
5. Install command: `bun install` (Vercel auto-detects Bun).
6. Click **Deploy**.

Vercel automatically:
- Runs `next build`.
- Deploys to a global CDN.
- Provisions a `*.vercel.app` URL.

### Self-managed (Node.js)

```bash
bun install
bun run build          # next build + standalone output copy
bun run start          # starts the standalone server
```

Use a process manager (PM2, systemd) and a reverse proxy (Caddy, Nginx) with
TLS.

## 5. Post-deploy

1. **Run migrations**: `bun run db:push` (or `bun run db:migrate deploy`).
2. **Seed** (only if starting fresh): `bun run scripts/seed.ts`.
3. **Create an admin user**: either seed, or register then `UPDATE User SET
   role='ADMIN' WHERE email='you@your-domain.com'`.
4. **Configure Stripe webhook**:
   - URL: `https://your-domain.com/api/payments/stripe/webhook`
   - Events: `payment_intent.succeeded`, `payment_intent.payment_failed`,
     `charge.refunded`.
   - Update `STRIPE_WEBHOOK_SECRET` with the new signing secret.
5. **Configure bKash callback URL** in the merchant portal:
   `https://your-domain.com/api/payments/bkash/callback`.
6. **Verify DNS** for `RESEND_FROM_EMAIL` domain (SPF/DKIM/DMARC).
7. **Set up Cloudinary** upload presets (see `docs/CLOUDINARY_SETUP.md`).
8. **Test the full flow**:
   - Register → verify email → login.
   - Browse products → add to cart → checkout → pay → receive confirmation.
   - Admin login → manage orders.

## 6. Custom domain

1. In Vercel → **Settings → Domains → Add**.
2. Add your apex and `www` domains.
3. Add the DNS records Vercel shows you (A/ANAME/CNAME).
4. Update `APP_URL`, `COOKIE_DOMAIN`, `BKASH_CALLBACK_URL` to the custom
   domain.

## 7. Continuous deployment

Vercel auto-deploys on every push to `main`. For preview environments, every
PR gets its own URL with isolated env vars — useful for testing schema changes
before merging.

## 8. Rollbacks

Vercel keeps every deployment. To roll back: **Project → Deployments →
"…" menu on a previous deployment → Promote to Production**.
