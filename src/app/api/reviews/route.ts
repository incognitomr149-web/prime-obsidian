import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, handleApiError, zodError, unauthorized, notFound } from "@/lib/api-response";
import { requireUser } from "@/lib/session";
import { reviewCreateSchema } from "@/lib/validation";
import { rateLimitByIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// ── GET /api/reviews?productId= ───────────────────────────────
// Returns approved reviews for a product, newest first.
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const productId = url.searchParams.get("productId");
    if (!productId) return ok({ items: [], summary: null });

    const [items, agg] = await Promise.all([
      db.review.findMany({
        where: { productId, isApproved: true },
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true, avatarUrl: true } } },
      }),
      db.product.findUnique({
        where: { id: productId },
        select: { rating: true, reviewCount: true },
      }),
    ]);

    // Distribution
    const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const r of items) distribution[r.rating] = (distribution[r.rating] || 0) + 1;

    return ok({
      items,
      summary: agg ? { rating: agg.rating, count: agg.reviewCount, distribution } : null,
    });
  } catch (e) {
    return handleApiError(e);
  }
}

// ── POST /api/reviews (auth required) ─────────────────────────
// Validates, prevents duplicates per user+product, recomputes product rating + reviewCount.
export async function POST(req: NextRequest) {
  try {
    let user;
    try {
      user = await requireUser();
    } catch {
      return unauthorized("Sign in to write a review");
    }

    const rl = rateLimitByIp(req, "review-post", { max: 10, windowMs: 60_000 });
    if (!rl.success) return ok({ error: "RATE_LIMIT" }, 429);

    const body = await req.json();
    const parsed = reviewCreateSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const d = parsed.data;

    const product = await db.product.findUnique({ where: { id: d.productId } });
    if (!product || !product.isActive) return notFound("Product not found");

    // Prevent duplicates per user+product (no compound unique constraint on Review,
    // so we use findFirst rather than findUnique with productId_userId)
    const existing = await db.review.findFirst({
      where: { productId: d.productId, userId: user.id },
      select: { id: true },
    });
    if (existing) return zodError(fakeError("comment", "You have already reviewed this product"));

    const review = await db.review.create({
      data: {
        productId: d.productId,
        userId: user.id,
        rating: d.rating,
        title: d.title,
        comment: d.comment,
        isApproved: false, // pending moderation
      },
      include: { user: { select: { name: true, avatarUrl: true } } },
    });

    // Recompute product rating + reviewCount from APPROVED reviews only.
    await recomputeProductRating(d.productId);

    return ok(review, 201);
  } catch (e) {
    return handleApiError(e);
  }
}

// ── helper: recompute rating + reviewCount ────────────────────
export async function recomputeProductRating(productId: string) {
  const approved = await db.review.findMany({
    where: { productId, isApproved: true },
    select: { rating: true },
  });
  const count = approved.length;
  const avg = count > 0 ? approved.reduce((s, r) => s + r.rating, 0) / count : 0;
  await db.product.update({
    where: { id: productId },
    data: { rating: Math.round(avg * 10) / 10, reviewCount: count },
  });
}

function fakeError(path: string, message: string) {
  return {
    issues: [{ code: "custom" as const, path: [path], message }],
  } as unknown as import("zod").ZodError;
}
