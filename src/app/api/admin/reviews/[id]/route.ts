import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handleApiError, ok, notFound } from "@/lib/api-response";
import { z } from "zod";

const updateSchema = z.object({
  isApproved: z.boolean(),
});

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await ctx.params;
    const body = await req.json();
    const parsed = updateSchema.parse(body);

    const existing = await db.review.findUnique({ where: { id } });
    if (!existing) return notFound("Review not found");

    const updated = await db.review.update({
      where: { id },
      data: { isApproved: parsed.isApproved },
      include: { product: { select: { id: true, name: true, slug: true } }, user: { select: { id: true, name: true, email: true } } },
    });

    // Recompute product rating when approval changes.
    const reviews = await db.review.findMany({
      where: { productId: updated.productId, isApproved: true },
      select: { rating: true },
    });
    if (reviews.length > 0) {
      const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
      await db.product.update({
        where: { id: updated.productId },
        data: { rating: Math.round(avg * 10) / 10, reviewCount: reviews.length },
      });
    } else {
      await db.product.update({
        where: { id: updated.productId },
        data: { rating: 0, reviewCount: 0 },
      });
    }

    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await ctx.params;
    const existing = await db.review.findUnique({ where: { id } });
    if (!existing) return notFound("Review not found");
    await db.review.delete({ where: { id } });
    return ok({ id });
  } catch (e) {
    return handleApiError(e);
  }
}
