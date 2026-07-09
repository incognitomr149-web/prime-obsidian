import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ok, fail, handleApiError, unauthorized } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const profileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().max(30).nullable().optional(),
  avatarUrl: z.string().url().max(500).nullable().optional(),
});

export async function GET(_req: NextRequest) {
  try {
    const user = await requireUser().catch(() => null);
    if (!user) return unauthorized();

    const full = await db.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatarUrl: true,
        role: true,
        emailVerified: true,
        createdAt: true,
      },
    });
    if (!full) return unauthorized();
    return ok({ user: full });
  } catch (e) {
    console.error("[account.profile.get] error", e);
    return handleApiError(e);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireUser().catch(() => null);
    if (!user) return unauthorized();

    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid JSON body", 400);

    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", 422, parsed.error.flatten());
    }

    const updated = await db.user.update({
      where: { id: user.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone } : {}),
        ...(parsed.data.avatarUrl !== undefined ? { avatarUrl: parsed.data.avatarUrl } : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatarUrl: true,
        role: true,
        emailVerified: true,
      },
    });
    return ok({ user: updated });
  } catch (e) {
    console.error("[account.profile.patch] error", e);
    return handleApiError(e);
  }
}
