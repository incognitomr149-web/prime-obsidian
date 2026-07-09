import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { resetPasswordSchema } from "@/lib/validation";
import { hashPassword, revokeAllUserRefreshTokens } from "@/lib/auth";
import { ok, fail, zodError, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid JSON body", 400);

    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const { token, password } = parsed.data;

    const user = await db.user.findUnique({ where: { resetToken: token } });
    if (!user || !user.resetTokenExpiry || user.resetTokenExpiry < new Date()) {
      return fail("INVALID_OR_EXPIRED_TOKEN", 400, {
        form: "This reset link is invalid or has expired. Please request a new one.",
      });
    }

    const passwordHash = await hashPassword(password);
    await db.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    // Invalidate any active sessions for this user.
    await revokeAllUserRefreshTokens(user.id);

    return ok({ ok: true });
  } catch (e) {
    console.error("[auth.reset-password] error", e);
    return handleApiError(e);
  }
}
