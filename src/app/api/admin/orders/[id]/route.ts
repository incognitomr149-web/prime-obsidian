import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handleApiError, ok, notFound } from "@/lib/api-response";
import { z } from "zod";
import { ORDER_STATUS, PAYMENT_STATUS } from "@/lib/constants";

const updateSchema = z.object({
  status: z.enum(ORDER_STATUS as unknown as [string, ...string[]]).optional(),
  paymentStatus: z.enum(PAYMENT_STATUS as unknown as [string, ...string[]]).optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await ctx.params;
    const body = await req.json();
    const parsed = updateSchema.parse(body);

    const existing = await db.order.findUnique({ where: { id } });
    if (!existing) return notFound("Order not found");

    const updated = await db.order.update({
      where: { id },
      data: {
        ...(parsed.status ? { status: parsed.status } : {}),
        ...(parsed.paymentStatus ? { paymentStatus: parsed.paymentStatus } : {}),
        ...(parsed.notes !== undefined ? { notes: parsed.notes } : {}),
      },
      select: { id: true, status: true, paymentStatus: true, notes: true },
    });

    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}
