// ============================================================
// OBSIDIAN — Edge Middleware
// 1. Protect /admin/* — verify access JWT (role === "ADMIN").
//    Invalid/missing → redirect to /account/login?next=<originalUrl>.
// 2. Set security headers on every other HTML response.
// Uses `jose` (Edge-compatible WebCrypto JWT) — works in the
// Next.js middleware Edge runtime without Node polyfills.
// ============================================================

import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const ACCESS_TOKEN_NAME = "obsidian_access";
const ACCESS_AUDIENCE = "obsidian:access";
const ISSUER = "obsidian";
const LOGIN_PATH = "/account/login";

interface AccessPayload {
  sub: string;
  email: string;
  role: string;
  type: "access";
}

function getSecret(): Uint8Array | null {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) return null;
  return new TextEncoder().encode(s);
}

/**
 * Verify the access JWT cookie using jose (WebCrypto — Edge safe).
 * Returns true only when signature, audience, issuer, expiry and
 * role all check out. Never throws — returns false on any failure
 * (expired, bad signature, malformed, wrong audience, etc.).
 */
async function isAdminToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = getSecret();
  if (!secret) return false;
  try {
    const { payload } = await jwtVerify<AccessPayload>(token, secret, {
      audience: ACCESS_AUDIENCE,
      issuer: ISSUER,
    });
    if (payload.type !== "access") return false;
    return payload.role === "ADMIN";
  } catch {
    // Any JWT verification failure (expired, bad signature, malformed,
    // wrong audience/issuer, etc.) means the token is not a valid admin
    // token — treat as unauthenticated and let the redirect happen.
    return false;
  }
}

/**
 * Security headers applied to all responses. CSP is intentionally
 * permissive (allow inline styles/scripts, data: URIs) so that
 * Next.js, Tailwind and shadcn continue to render correctly while
 * still restricting frame ancestors and external connections.
 */
function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), browsing-topics=(), interest-cohort=()",
  );
  res.headers.set("X-DNS-Prefetch-Control", "on");
  res.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  res.headers.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://checkout.stripe.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: blob: https: http:",
      "font-src 'self' data: https://fonts.gstatic.com",
      "connect-src 'self' https: ws: wss:",
      "frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://checkout.stripe.com",
      "frame-ancestors 'self'",
      "form-action 'self' https:",
      "base-uri 'self'",
      "object-src 'none'",
    ].join("; "),
  );
  return res;
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isAdminPath = pathname.startsWith("/admin");

  if (isAdminPath) {
    const token = req.cookies.get(ACCESS_TOKEN_NAME)?.value;
    if (!(await isAdminToken(token))) {
      const loginUrl = req.nextUrl.clone();
      loginUrl.pathname = LOGIN_PATH;
      const next = `${pathname}${search || ""}`;
      loginUrl.search = `?next=${encodeURIComponent(next)}`;
      const res = NextResponse.redirect(loginUrl);
      return applySecurityHeaders(res);
    }
  }

  // For all other matched routes, just attach security headers and continue.
  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  // Run on /admin/* (guard) and on every other path that is NOT a static
  // asset, API route, Next internals, /products image folder, or root-level
  // static files. Keep this conservative so the landing page renders correctly.
  matcher: [
    "/admin/:path*",
    "/((?!api|_next/static|_next/image|favicon.ico|logo.svg|products|robots.txt|sitemap.xml|manifest.webmanifest|uploads).*)",
  ],
};
