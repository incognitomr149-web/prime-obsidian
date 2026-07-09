import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import {
  hashPassword,
  revokeAllUserRefreshTokens,
  verifyPassword,
} from "@/lib/auth";
import { ok, fail, handleApiError, unauthorized } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Include at least one uppercase letter")
    .regex(/[a-z]/, "Include at least one lowercase letter")
    .regex(/[0-9]/, "Include at least one number"),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser().catch(() => null);
    if (!user) return unauthorized();

    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid JSON body", 400);

    const parsed = passwordChangeSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", 422, parsed.error.flatten());
    }

    if (parsed.data.currentPassword === parsed.data.newPassword) {
      return fail("PASSWORD_SAME", 400, {
        form: "New password must be different from your current password.",
      });
    }

    const dbUser = await db.user.findUnique({ where: { id: user.id } });
    if (!dbUser) return unauthorized();

    const valid = await verifyPassword(parsed.data.currentPassword, dbUser.passwordHash);
    if (!valid) {
      return fail("INVALID_CURRENT_PASSWORD", 400, {
        currentPassword: "Current password is incorrect.",
      });
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    await db.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    // Invalidate all sessions for security — forces re-login everywhere.
    await revokeAllUserRefreshTokens(user.id);

    return ok({ ok: true });
  } catch (e) {
    console.error("[account.password] error", e);
    return handleApiError(e);
  }
}
