import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requestResetSchema } from "@/lib/validation";
import { generateToken } from "@/lib/auth";
import { rateLimitByIp } from "@/lib/rate-limit";
import { ok, fail, zodError, handleApiError } from "@/lib/api-response";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

const ONE_HOUR = 60 * 60 * 1000;

export async function POST(req: NextRequest) {
  try {
    const limited = rateLimitByIp(req, "request-reset", { max: 5, windowMs: 15 * 60_000 });
    if (!limited.success) {
      return fail("TOO_MANY_REQUESTS", 429, { resetAt: limited.resetAt });
    }

    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid JSON body", 400);

    const parsed = requestResetSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const { email } = parsed.data;

    // Always return success (don't leak which emails exist) but only set the
    // reset token if the user is actually in our database.
    const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (user) {
      const resetToken = generateToken(48);
      const resetTokenExpiry = new Date(Date.now() + ONE_HOUR);
      await db.user.update({
        where: { id: user.id },
        data: { resetToken, resetTokenExpiry },
      });

      const resetUrl = `${env.APP_URL}/account/reset-password?token=${resetToken}`;
      try {
        const emailMod = await import("@/lib/services/email");
        const send = (emailMod as {
          sendPasswordResetEmail?: (a: string, b: string, c: string) => Promise<unknown>;
        }).sendPasswordResetEmail;
        if (typeof send === "function") {
          await send(user.email, user.name ?? "Member", resetUrl);
        } else {
          console.info(`[auth.request-reset] reset link (email service unavailable): ${resetUrl}`);
        }
      } catch {
        console.info(`[auth.request-reset] reset link (email service unavailable): ${resetUrl}`);
      }
    }

    return ok({ ok: true });
  } catch (e) {
    console.error("[auth.request-reset] error", e);
    return handleApiError(e);
  }
}
