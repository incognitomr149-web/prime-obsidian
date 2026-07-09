import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ok, fail, zodError, handleApiError, unauthorized } from "@/lib/api-response";
import { addressSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * GET /api/addresses — current user's saved addresses.
 */
export async function GET(_req: NextRequest) {
  try {
    const user = await requireUser().catch(() => null);
    if (!user) return unauthorized();

    const addresses = await db.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
    return ok({ addresses });
  } catch (e) {
    console.error("[addresses.list] error", e);
    return handleApiError(e);
  }
}

/**
 * POST /api/addresses — create address. If isDefault, unset others.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser().catch(() => null);
    if (!user) return unauthorized();

    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid JSON body", 400);

    const parsed = addressSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const data = parsed.data;

    if (data.isDefault) {
      await db.address.updateMany({
        where: { userId: user.id, isDefault: true },
        data: { isDefault: false },
      });
    }

    const address = await db.address.create({
      data: {
        userId: user.id,
        fullName: data.fullName,
        phone: data.phone,
        line1: data.line1,
        line2: data.line2,
        city: data.city,
        state: data.state,
        postalCode: data.postalCode,
        country: data.country,
        isDefault: data.isDefault,
      },
    });
    return ok({ address }, 201);
  } catch (e) {
    console.error("[addresses.create] error", e);
    return handleApiError(e);
  }
}
