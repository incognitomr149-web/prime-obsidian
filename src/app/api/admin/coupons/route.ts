import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handleApiError, ok, fail } from "@/lib/api-response";
import { couponSchema } from "@/lib/validation";

export async function GET() {
  try {
    await requireAdmin();
    const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
    return ok(coupons);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = couponSchema.parse({ ...body, code: (body.code ?? "").toString().toUpperCase() });

    const clash = await db.coupon.findUnique({ where: { code: parsed.code } });
    if (clash) return fail("Coupon code already exists", 409);

    const coupon = await db.coupon.create({
      data: {
        code: parsed.code,
        description: parsed.description ?? null,
        type: parsed.type,
        value: parsed.value,
        minOrder: parsed.minOrder,
        maxDiscount: parsed.maxDiscount ?? null,
        usageLimit: parsed.usageLimit ?? null,
        startsAt: parsed.startsAt ?? new Date(),
        expiresAt: parsed.expiresAt ?? null,
        isActive: parsed.isActive,
      },
    });
    return ok(coupon, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
