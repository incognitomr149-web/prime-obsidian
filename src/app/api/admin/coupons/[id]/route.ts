import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handleApiError, ok, notFound } from "@/lib/api-response";
import { z } from "zod";

const updateSchema = z.object({
  description: z.string().max(200).optional().nullable(),
  type: z.enum(["PERCENT", "FIXED"]).optional(),
  value: z.number().positive().optional(),
  minOrder: z.number().min(0).optional(),
  maxDiscount: z.number().positive().optional().nullable(),
  usageLimit: z.number().int().positive().optional().nullable(),
  startsAt: z.coerce.date().optional(),
  expiresAt: z.coerce.date().optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await ctx.params;
    const body = await req.json();
    const parsed = updateSchema.parse(body);

    const existing = await db.coupon.findUnique({ where: { id } });
    if (!existing) return notFound("Coupon not found");

    const updated = await db.coupon.update({
      where: { id },
      data: {
        ...(parsed.description !== undefined ? { description: parsed.description } : {}),
        ...(parsed.type ? { type: parsed.type } : {}),
        ...(parsed.value ? { value: parsed.value } : {}),
        ...(parsed.minOrder !== undefined ? { minOrder: parsed.minOrder } : {}),
        ...(parsed.maxDiscount !== undefined ? { maxDiscount: parsed.maxDiscount } : {}),
        ...(parsed.usageLimit !== undefined ? { usageLimit: parsed.usageLimit } : {}),
        ...(parsed.startsAt ? { startsAt: parsed.startsAt } : {}),
        ...(parsed.expiresAt !== undefined ? { expiresAt: parsed.expiresAt } : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
      },
    });
    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await ctx.params;
    const existing = await db.coupon.findUnique({ where: { id } });
    if (!existing) return notFound("Coupon not found");
    await db.coupon.delete({ where: { id } });
    return ok({ id });
  } catch (e) {
    return handleApiError(e);
  }
}
