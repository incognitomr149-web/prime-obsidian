import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, handleApiError, unauthorized, forbidden, notFound } from "@/lib/api-response";
import { requireUser, requireAdmin } from "@/lib/session";
import { recomputeProductRating } from "../route";

export const dynamic = "force-dynamic";

// ── PATCH /api/reviews/[id] (admin) ───────────────────────────
// Body: { isApproved: boolean } — toggles approval status and recomputes product rating.
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    let admin;
    try {
      admin = await requireAdmin();
    } catch (e) {
      if ((e as Error).message === "UNAUTHORIZED") return unauthorized();
      return forbidden();
    }

    const { id } = await ctx.params;
    const review = await db.review.findUnique({ where: { id } });
    if (!review) return notFound("Review not found");

    const body = await req.json().catch(() => ({}));
    const isApproved = Boolean(body?.isApproved);

    const updated = await db.review.update({
      where: { id },
      data: { isApproved },
    });

    // Recompute the product's rating + reviewCount after status change
    await recomputeProductRating(review.productId);

    await db.auditLog.create({
      data: {
        userId: admin.id,
        action: isApproved ? "REVIEW_APPROVE" : "REVIEW_UNAPPROVE",
        entity: "Review",
        entityId: review.id,
        metadata: JSON.stringify({ productId: review.productId }),
      },
    });

    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}

// ── DELETE /api/reviews/[id] (admin or owner) ─────────────────
export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    let user;
    try {
      user = await requireUser();
    } catch {
      return unauthorized("Sign in to delete a review");
    }

    const { id } = await ctx.params;
    const review = await db.review.findUnique({ where: { id } });
    if (!review) return notFound("Review not found");

    if (review.userId !== user.id && user.role !== "ADMIN") {
      return forbidden("You can only delete your own reviews");
    }

    await db.review.delete({ where: { id } });
    // Recompute product rating after deletion
    await recomputeProductRating(review.productId);

    if (user.role === "ADMIN") {
      await db.auditLog.create({
        data: {
          userId: user.id,
          action: "REVIEW_DELETE",
          entity: "Review",
          entityId: review.id,
          metadata: JSON.stringify({ productId: review.productId }),
        },
      });
    }

    return ok({ id });
  } catch (e) {
    return handleApiError(e);
  }
}
