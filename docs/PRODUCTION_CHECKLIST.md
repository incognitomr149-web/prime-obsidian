# Production Checklist · OBSIDIAN

A pre-launch checklist covering security, performance, observability and
correctness. Tick every box before going live.

## 🔐 Security

- [ ] `JWT_SECRET` and `JWT_REFRESH_SECRET` are 64+ char random hex strings
      (not the dev defaults).
- [ ] `COOKIE_SECURE="true"` — auth cookies only set over HTTPS.
- [ ] `COOKIE_DOMAIN` set to the production domain (not `localhost`).
- [ ] `BCRYPT_SALT_ROUNDS` is `12` or higher.
- [ ] Stripe / bKash / Cloudinary / Resend env vars use real production keys
      (not `placeholder_*`).
- [ ] Stripe webhook signature verification enabled (`STRIPE_WEBHOOK_SECRET`
      set; `constructEvent` used in webhook route).
- [ ] bKash callback URL is HTTPS and publicly reachable.
- [ ] Cloudinary API secret is server-side only — never shipped to client.
- [ ] All `/admin/*` routes are protected by middleware AND `requireAdmin()`
      server-side (defence in depth).
- [ ] Rate limiting enabled on auth endpoints (`/api/auth/login`,
      `/api/auth/register`, `/api/auth/request-reset`) and contact form
      (`/api/contact`).
- [ ] CORS is locked down — no `Access-Control-Allow-Origin: *` on auth
      endpoints.
- [ ] `Strict-Transport-Security`, `X-Frame-Options: SAMEORIGIN`,
      `X-Content-Type-Options: nosniff`, `Referrer-Policy`, CSP headers
      present on all responses (set by `src/middleware.ts`).
- [ ] No secrets committed to git (`.env` is in `.gitignore`).
- [ ] Database user has least-privilege permissions (no superuser).
- [ ] Admin user password is strong and rotated.

## 💳 Payments

- [ ] Stripe keys switched from `sk_test_*` / `pk_test_*` to `sk_live_*` /
      `pk_live_*`.
- [ ] Stripe webhook endpoint registered in production dashboard, signing
      secret set in env.
- [ ] Test a real card payment end-to-end with a small amount.
- [ ] Test refund flow → `charge.refunded` webhook updates order status.
- [ ] bKash switched from sandbox to production (`BKASH_BASE_URL` updated).
- [ ] bKash callback URL whitelisted in merchant portal.
- [ ] Test a real bKash payment end-to-end.
- [ ] Order idempotency: webhook retries do not double-process orders
      (check by `providerTxnId` uniqueness).

## 📧 Email

- [ ] `RESEND_API_KEY` is a production key.
- [ ] Sending domain verified in Resend (SPF, DKIM, DMARC records added).
- [ ] `RESEND_FROM_EMAIL` uses the verified domain.
- [ ] Test: register → receive verification email.
- [ ] Test: forgot password → receive reset email.
- [ ] Test: complete order → receive order confirmation email.
- [ ] Test: contact form → concierge receives forwarded email.

## 🗄️ Database

- [ ] Switched from SQLite to PostgreSQL.
- [ ] `prisma migrate deploy` ran successfully.
- [ ] Backups configured (daily snapshot minimum).
- [ ] Connection pooling enabled (PgBouncer / Neon pooler / Supabase pooler).
- [ ] Seed ran (categories, products, coupons) or admin manually created
      catalog.
- [ ] `DATABASE_URL` uses SSL (`?sslmode=require`).

## ⚡ Performance

- [ ] Images optimised — Cloudinary transformations (`q_auto,f_auto,w_1600`)
      applied to all product images.
- [ ] Next.js Image component used for storefront images where possible.
- [ ] Static pages (`/about`, `/contact`, `/privacy`, `/terms`) are
      statically rendered.
- [ ] Sitemap (`/sitemap.xml`) reachable and submitted to Google Search
      Console.
- [ ] `robots.txt` reachable and correct (disallows `/admin`, `/account`,
      `/api`).
- [ ] Web manifest (`/manifest.webmanifest`) reachable.
- [ ] No N+1 queries in product listing or order detail pages.
- [ ] Lighthouse performance score > 90 on landing page.

## 🔍 SEO

- [ ] `<title>` and `<meta name="description">` set on every page (via
      `metadata` export).
- [ ] Open Graph + Twitter Card images configured.
- [ ] Canonical URLs set on product pages.
- [ ] Product page JSON-LD (`Product` schema) present (Subagent B).
- [ ] Sitemap submitted to Google Search Console and Bing Webmaster Tools.
- [ ] All product URLs return 200 (no broken links from sitemap).

## 📊 Observability

- [ ] Error tracking configured (Sentry / Vercel's built-in error logging /
      Logflare).
- [ ] Logs aggregated (Vercel logs / external log drain).
- [ ] Uptime monitoring (UptimeRobot / BetterUptime) on `https://your-domain.com/`.
- [ ] Stripe webhook events monitored — failed deliveries retried.
- [ ] Database slow-query log enabled.
- [ ] Alert on 5xx error rate > 1% over 5 minutes.

## 🛡️ Reliability

- [ ] Refresh-token rotation working (old token revoked after refresh).
- [ ] Logout revokes all refresh tokens (`revokeAllUserRefreshTokens`).
- [ ] Cart persisted server-side per logged-in user.
- [ ] Out-of-stock products show "Sold out" — cannot be added to cart.
- [ ] Low-stock alerts firing in admin dashboard.
- [ ] Coupon validation: expired / over-limit / below-minimum coupons
      rejected.
- [ ] Order status lifecycle correct: PENDING → PAID → PROCESSING → SHIPPED
      → DELIVERED (and CANCELLED / REFUNDED branches).

## 📱 UX

- [ ] Mobile-first layouts verified on real devices (iOS Safari, Android
      Chrome).
- [ ] All interactive elements ≥ 44px touch target.
- [ ] Sticky footer sits at viewport bottom on short pages, pushed down on
      long pages.
- [ ] Loading states on all async operations (skeletons / spinners).
- [ ] Error messages are actionable (no bare "Error").
- [ ] Toast notifications on cart add, login, checkout success.
- [ ] Dark/light theme toggle works.
- [ ] Keyboard navigation works on all menus, dialogs, dropdowns.
- [ ] Screen reader announces key actions (add to cart, place order).

## 🧪 Final smoke test

- [ ] Register as new customer → verify email → login.
- [ ] Browse `/products` with filters (category, featured, limited, sort).
- [ ] Open a product detail page → add to cart.
- [ ] Apply coupon `WELCOME10` → see discount.
- [ ] Checkout with Stripe → order confirmed → confirmation email received.
- [ ] Checkout with bKash (if serving BD) → order confirmed.
- [ ] View order history in `/account/orders`.
- [ ] Add a product to wishlist → see it in `/account/wishlist`.
- [ ] Admin login → view dashboard → update an order's status → see it
      reflected on customer's order page.
- [ ] Submit contact form → concierge email received.
- [ ] Log out → try accessing `/admin` → redirected to login.

## 🚀 Go-live

- [ ] DNS propagated (check with `dig your-domain.com`).
- [ ] SSL certificate valid (check with `curl -vI https://your-domain.com`).
- [ ] `APP_URL` matches the production domain.
- [ ] All team members have been notified of the launch.
- [ ] A rollback plan is documented (Vercel: promote previous deployment).

---

**If any box is unchecked, do not go live.** Resolve the gap first.
