import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { addressSchema } from "@/lib/validation";
import { requireUser } from "@/lib/session";
import { ok, fail, notFound, zodError, handleApiError, unauthorized } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser().catch(() => null);
    if (!user) return unauthorized();

    const { id } = await ctx.params;
    const existing = await db.address.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return notFound("Address not found");
    }

    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid JSON body", 400);

    const parsed = addressSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const data = parsed.data;

    if (data.isDefault) {
      await db.address.updateMany({
        where: { userId: user.id, isDefault: true, NOT: { id } },
        data: { isDefault: false },
      });
    }

    const address = await db.address.update({
      where: { id },
      data: {
        fullName: data.fullName,
        phone: data.phone,
        line1: data.line1,
        line2: data.line2,
        city: data.city,
        state: data.state,
        postalCode: data.postalCode,
        country: data.country,
        isDefault: data.isDefault,
      },
    });
    return ok({ address });
  } catch (e) {
    console.error("[addresses.update] error", e);
    return handleApiError(e);
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser().catch(() => null);
    if (!user) return unauthorized();

    const { id } = await ctx.params;
    const existing = await db.address.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return notFound("Address not found");
    }

    await db.address.delete({ where: { id } });
    return ok({ ok: true });
  } catch (e) {
    console.error("[addresses.delete] error", e);
    return handleApiError(e);
  }
}
