import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ok, fail, zodError, handleApiError, notFound, forbidden } from "@/lib/api-response";
import { z } from "zod";
import { ORDER_STATUS } from "@/lib/constants";

/**
 * GET /api/orders/[id] — order detail. Ownership: customer owns, admin sees all.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const order = await db.order.findUnique({
      where: { id },
      include: {
        items: true,
        transactions: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!order) return notFound("Order not found");
    if (order.userId !== user.id && user.role !== "ADMIN") return forbidden();
    return ok(order);
  } catch (e) {
    return handleApiError(e);
  }
}

const patchSchema = z.object({
  status: z.enum(ORDER_STATUS as unknown as [string, ...string[]]).optional(),
  paymentStatus: z.enum(["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
  trackingNumber: z.string().optional(),
});

/**
 * PATCH /api/orders/[id] — admin: update status / payment status.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    if (user.role !== "ADMIN") return forbidden();
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const order = await db.order.findUnique({ where: { id } });
    if (!order) return notFound("Order not found");
    const data: Record<string, unknown> = {};
    if (parsed.data.status) data.status = parsed.data.status;
    if (parsed.data.paymentStatus) data.paymentStatus = parsed.data.paymentStatus;
    const updated = await db.order.update({ where: { id }, data });
    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}
