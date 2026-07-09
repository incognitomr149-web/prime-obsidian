/**
 * OBSIDIAN — Pricing & totals computation
 * Single source of truth for cart/order totals, discounts, tax and shipping.
 * Server-side only — never trust client-supplied totals.
 */
import { db } from "@/lib/db";
import type { Coupon, CartItem } from "@prisma/client";

export const TAX_RATE = 0.08; // 8%
export const FREE_SHIPPING_THRESHOLD = 150; // USD
export const SHIPPING_FEE = 15; // USD

export type CartLineWithProduct = CartItem & {
  product: { id: string; name: string; slug: string; price: number; isActive: boolean; images: { url: string }[]; variants?: { id: string; name: string; value: string; priceAdjustment: number }[] };
};

export type TotalsInput = {
  subtotal: number;
  discount: number;
  couponCode?: string | null;
};

export type ComputedTotals = {
  subtotal: number;
  discount: number;
  tax: number;
  shipping: number;
  total: number;
  couponCode: string | null;
};

export function computeTotals(input: TotalsInput): ComputedTotals {
  const subtotal = Math.max(0, input.subtotal);
  const discount = Math.min(input.discount, subtotal);
  const discountedSubtotal = subtotal - discount;
  const tax = Math.round(discountedSubtotal * TAX_RATE * 100) / 100;
  const shipping =
    discountedSubtotal >= FREE_SHIPPING_THRESHOLD || discountedSubtotal === 0
      ? 0
      : SHIPPING_FEE;
  const total = Math.round((discountedSubtotal + tax + shipping) * 100) / 100;
  return {
    subtotal: round2(subtotal),
    discount: round2(discount),
    tax,
    shipping,
    total,
    couponCode: input.couponCode ?? null,
  };
}

/**
 * Compute the discount amount for a given coupon against a subtotal.
 * Returns 0 if coupon is invalid/inactive/expired/under minOrder.
 */
export function computeCouponDiscount(coupon: Coupon, subtotal: number): number {
  const now = new Date();
  if (!coupon.isActive) return 0;
  if (coupon.startsAt && coupon.startsAt > now) return 0;
  if (coupon.expiresAt && coupon.expiresAt < now) return 0;
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return 0;
  if (subtotal < coupon.minOrder) return 0;
  let discount = 0;
  if (coupon.type === "PERCENT") {
    discount = (subtotal * coupon.value) / 100;
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  } else {
    discount = coupon.value;
  }
  return Math.min(round2(discount), subtotal);
}

/**
 * Look up a coupon by code (case-insensitive) and return discount for subtotal,
 * or null if not found/invalid.
 */
export async function validateCoupon(
  code: string,
  subtotal: number,
): Promise<{ coupon: Coupon; discount: number } | null> {
  const coupon = await db.coupon.findFirst({
    where: { code: code.toUpperCase() },
  });
  if (!coupon) return null;
  const discount = computeCouponDiscount(coupon, subtotal);
  if (discount <= 0) return null;
  return { coupon, discount };
}

/**
 * Sum a list of cart items into a subtotal (unitPrice * quantity).
 */
export function subtotalFromItems(
  items: { unitPrice: number; quantity: number }[],
): number {
  return round2(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0));
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Generate a human-friendly order number, e.g. OBS-2026-AB12CD.
 */
export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `OBS-${year}-${rand}`;
}
