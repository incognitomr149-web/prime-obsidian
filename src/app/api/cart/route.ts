import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ok, fail, unauthorized, zodError, handleApiError, notFound } from "@/lib/api-response";
import { cartItemSchema } from "@/lib/validation";
import { z } from "zod";

/**
 * GET /api/cart — current user's cart with items + product (images + variants).
 */
export async function GET() {
  try {
    const user = await requireUser();
    const cart = await db.cart.upsert({
      where: { userId: user.id },
      create: { userId: user.id },
      update: {},
      include: {
        items: {
          orderBy: { createdAt: "asc" },
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                compareAtPrice: true,
                isActive: true,
                stock: true,
                images: { select: { url: true }, take: 1 },
                variants: { select: { id: true, name: true, value: true, priceAdjustment: true } },
              },
            },
          },
        },
      },
    });
    return ok(cart);
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * POST /api/cart — add an item. Validates cartItemSchema. Upserts CartItem
 * (same product+variant merges). Sets unitPrice from product.price + variant
 * adjustment.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = cartItemSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const { productId, variantId, quantity } = parsed.data;

    const product = await db.product.findUnique({
      where: { id: productId },
      select: { id: true, price: true, isActive: true, stock: true, variants: true },
    });
    if (!product || !product.isActive) return notFound("Product not available");
    if (product.stock < quantity) return fail("Insufficient stock", 409);

    let variantAdjustment = 0;
    if (variantId) {
      const variant = product.variants.find((v) => v.id === variantId);
      if (!variant) return fail("Invalid variant", 400);
      variantAdjustment = variant.priceAdjustment;
    }
    const unitPrice = Math.round((product.price + variantAdjustment) * 100) / 100;

    const cart = await db.cart.upsert({
      where: { userId: user.id },
      create: { userId: user.id },
      update: {},
    });

    const existing = await db.cartItem.findFirst({
      where: { cartId: cart.id, productId, variantId: variantId ?? null },
    });
    if (existing) {
      const newQty = existing.quantity + quantity;
      if (newQty > 99) return fail("Maximum quantity reached", 400);
      const updated = await db.cartItem.update({
        where: { id: existing.id },
        data: { quantity: newQty, unitPrice },
        include: { product: { select: { name: true, images: { select: { url: true }, take: 1 } } } },
      });
      return ok(updated, 201);
    }
    const created = await db.cartItem.create({
      data: { cartId: cart.id, productId, variantId, quantity, unitPrice },
      include: { product: { select: { name: true, images: { select: { url: true }, take: 1 } } } },
    });
    return ok(created, 201);
  } catch (e) {
    return handleApiError(e);
  }
}

const patchSchema = z.object({ itemId: z.string(), quantity: z.number().int().min(0).max(99) });

/**
 * PATCH /api/cart — update item quantity (remove if 0).
 */
export async function PATCH(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const { itemId, quantity } = parsed.data;

    const cart = await db.cart.findUnique({ where: { userId: user.id } });
    if (!cart) return notFound("Cart not found");
    const item = await db.cartItem.findUnique({ where: { id: itemId } });
    if (!item || item.cartId !== cart.id) return notFound("Cart item not found");

    if (quantity === 0) {
      await db.cartItem.delete({ where: { id: itemId } });
      return ok({ id: itemId, removed: true });
    }
    const updated = await db.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });
    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * DELETE /api/cart?itemId=ID — remove a single item, or clear cart if no itemId.
 */
export async function DELETE(req: NextRequest) {
  try {
    const user = await requireUser();
    const itemId = req.nextUrl.searchParams.get("itemId");
    const cart = await db.cart.findUnique({ where: { userId: user.id } });
    if (!cart) return ok({ cleared: true });
    if (itemId) {
      const item = await db.cartItem.findUnique({ where: { id: itemId } });
      if (!item || item.cartId !== cart.id) return notFound("Cart item not found");
      await db.cartItem.delete({ where: { id: itemId } });
      return ok({ id: itemId, removed: true });
    }
    await db.cartItem.deleteMany({ where: { cartId: cart.id } });
    await db.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    return ok({ cleared: true });
  } catch (e) {
    return handleApiError(e);
  }
}
