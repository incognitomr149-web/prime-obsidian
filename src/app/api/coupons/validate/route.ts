import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ok, fail, zodError, handleApiError } from "@/lib/api-response";
import { z } from "zod";
import { validateCoupon } from "@/lib/services/pricing";

const validateSchema = z.object({
  code: z.string().min(2).max(40),
  subtotal: z.number().min(0),
});

/**
 * POST /api/coupons/validate — validate a coupon against a subtotal.
 * Returns discount + coupon id, or 400 with reason.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = validateSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const { code, subtotal } = parsed.data;

    const coupon = await db.coupon.findFirst({
      where: { code: code.toUpperCase() },
    });
    if (!coupon) return fail("Coupon not found", 404, { reason: "NOT_FOUND" });
    if (!coupon.isActive) return fail("Coupon is inactive", 400, { reason: "INACTIVE" });
    const now = new Date();
    if (coupon.startsAt && coupon.startsAt > now)
      return fail("Coupon not yet active", 400, { reason: "NOT_STARTED" });
    if (coupon.expiresAt && coupon.expiresAt < now)
      return fail("Coupon has expired", 400, { reason: "EXPIRED" });
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit)
      return fail("Coupon usage limit reached", 400, { reason: "USAGE_LIMIT" });
    if (subtotal < coupon.minOrder)
      return fail(`Minimum order of $${coupon.minOrder.toFixed(2)} required`, 400, {
        reason: "MIN_ORDER",
        minOrder: coupon.minOrder,
      });

    const result = await validateCoupon(code, subtotal);
    if (!result) return fail("Coupon not applicable", 400, { reason: "NOT_APPLICABLE" });

    return ok({
      couponId: result.coupon.id,
      code: result.coupon.code,
      type: result.coupon.type,
      value: result.coupon.value,
      discount: result.discount,
      newSubtotal: Math.max(0, subtotal - result.discount),
    });
  } catch (e) {
    return handleApiError(e);
  }
}
