import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validation";
import {
  persistRefreshToken,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
  verifyPassword,
} from "@/lib/auth";
import { rateLimitByIp } from "@/lib/rate-limit";
import { ok, fail, zodError, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const limited = rateLimitByIp(req, "login", { max: 5, windowMs: 15 * 60_000 });
    if (!limited.success) {
      return fail("TOO_MANY_REQUESTS", 429, { resetAt: limited.resetAt });
    }

    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid JSON body", 400);

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const { email, password } = parsed.data;

    const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) {
      // Side-channel mitigation: still run a hash comparison to keep timing similar.
      await verifyPassword(password, "$2a$12$abcdefghijklmnopqrstuv");
      return fail("INVALID_CREDENTIALS", 401, {
        form: "Email or password is incorrect.",
      });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return fail("INVALID_CREDENTIALS", 401, {
        form: "Email or password is incorrect.",
      });
    }

    if (!user.isActive) {
      return fail("ACCOUNT_DISABLED", 403, {
        form: "Your account has been disabled. Contact concierge.",
      });
    }

    const accessToken = signAccessToken({ sub: user.id, email: user.email, role: user.role });
    const refresh = signRefreshToken(user.id);
    await persistRefreshToken(user.id, refresh.token, refresh.expiresAt);
    await setAuthCookies(accessToken, refresh.token);

    return ok({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        emailVerified: user.emailVerified ? true : false,
        avatarUrl: user.avatarUrl,
      },
      emailVerified: user.emailVerified ? true : false,
    });
  } catch (e) {
    console.error("[auth.login] error", e);
    return handleApiError(e);
  }
}
