import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { registerSchema } from "@/lib/validation";
import {
  generateToken,
  hashPassword,
  persistRefreshToken,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
} from "@/lib/auth";
import { rateLimitByIp } from "@/lib/rate-limit";
import { ok, fail, zodError, handleApiError } from "@/lib/api-response";
import { env } from "@/lib/env";
import { ROLES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const limited = rateLimitByIp(req, "register", { max: 5, windowMs: 15 * 60_000 });
    if (!limited.success) {
      return fail("TOO_MANY_REQUESTS", 429, { resetAt: limited.resetAt });
    }

    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid JSON body", 400);

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const { name, email, password } = parsed.data;

    const existing = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) {
      return fail("EMAIL_ALREADY_REGISTERED", 409, {
        email: "An account with this email already exists.",
      });
    }

    const passwordHash = await hashPassword(password);
    const verifyToken = generateToken(48);
    const user = await db.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        passwordHash,
        role: ROLES.CUSTOMER,
        emailVerifyToken: verifyToken,
      },
      select: { id: true, email: true, name: true, role: true, emailVerified: true },
    });

    const accessToken = signAccessToken({ sub: user.id, email: user.email, role: user.role });
    const refresh = signRefreshToken(user.id);
    await persistRefreshToken(user.id, refresh.token, refresh.expiresAt);
    await setAuthCookies(accessToken, refresh.token);

    // Send verification email (Subagent E's email service may not exist yet —
    // degrade gracefully by logging the verification URL).
    const verifyUrl = `${env.APP_URL}/account/verify-email?token=${verifyToken}`;
    try {
      const emailMod = await import("@/lib/services/email");
      const send = (emailMod as {
        sendVerificationEmail?: (a: string, b: string, c: string) => Promise<unknown>;
      }).sendVerificationEmail;
      if (typeof send === "function") {
        await send(user.email, user.name ?? "Member", verifyUrl);
      } else {
        console.info(`[auth.register] verification link (email service unavailable): ${verifyUrl}`);
      }
    } catch {
      console.info(`[auth.register] verification link (email service unavailable): ${verifyUrl}`);
    }

    return ok(
      {
        user: { ...user, emailVerified: user.emailVerified ? true : false },
        verifyUrl: env.NODE_ENV === "development" ? verifyUrl : undefined,
      },
      201,
    );
  } catch (e) {
    console.error("[auth.register] error", e);
    return handleApiError(e);
  }
}
