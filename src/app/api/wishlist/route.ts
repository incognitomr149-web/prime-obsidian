import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ok, fail, zodError, handleApiError, notFound } from "@/lib/api-response";
import { z } from "zod";

/**
 * GET /api/wishlist — current user's wishlist items with product summary.
 */
export async function GET() {
  try {
    const user = await requireUser();
    const items = await db.wishlistItem.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            price: true,
            compareAtPrice: true,
            rating: true,
            reviewCount: true,
            isLimited: true,
            isFeatured: true,
            isActive: true,
            category: { select: { name: true } },
            images: { select: { url: true }, take: 1 },
          },
        },
      },
    });
    return ok(items);
  } catch (e) {
    return handleApiError(e);
  }
}

const addSchema = z.object({ productId: z.string().min(1) });

/**
 * POST /api/wishlist — add a product to wishlist (unique user+product).
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = addSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const { productId } = parsed.data;
    const product = await db.product.findUnique({ where: { id: productId }, select: { id: true, isActive: true } });
    if (!product || !product.isActive) return notFound("Product not found");

    const existing = await db.wishlistItem.findUnique({
      where: { userId_productId: { userId: user.id, productId } },
    });
    if (existing) return ok(existing);

    const created = await db.wishlistItem.create({
      data: { userId: user.id, productId },
    });
    return ok(created, 201);
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * DELETE /api/wishlist?productId=ID — remove a product from wishlist.
 */
export async function DELETE(req: NextRequest) {
  try {
    const user = await requireUser();
    const productId = req.nextUrl.searchParams.get("productId");
    if (!productId) return fail("productId query is required", 400);
    const existing = await db.wishlistItem.findUnique({
      where: { userId_productId: { userId: user.id, productId } },
    });
    if (!existing) return notFound("Wishlist item not found");
    await db.wishlistItem.delete({ where: { id: existing.id } });
    return ok({ id: existing.id, removed: true });
  } catch (e) {
    return handleApiError(e);
  }
}
