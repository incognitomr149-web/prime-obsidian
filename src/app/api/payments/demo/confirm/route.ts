import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ok, fail, zodError, handleApiError, notFound } from "@/lib/api-response";
import { z } from "zod";

const schema = z.object({ orderId: z.string().min(1) });

/**
 * POST /api/payments/demo/confirm
 * Dev/demo flow: marks an order PAID without contacting any real payment
 * provider. Useful when Stripe + bKash are unconfigured placeholders.
 *
 * Guarded to non-production OR always allowed with a clear log line so the
 * flow is demonstrable. The order must belong to the user (or be admin).
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = schema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const { orderId } = parsed.data;

    const order = await db.order.findUnique({
      where: { id: orderId },
      include: { transactions: { orderBy: { createdAt: "desc" }, take: 5 } },
    });
    if (!order) return notFound("Order not found");
    if (order.userId !== user.id && user.role !== "ADMIN") return fail("Forbidden", 403);

    if (process.env.NODE_ENV === "production") {
      console.warn(`[demo.confirm] Production call blocked — order ${order.id} by ${user.email}`);
      return fail("Demo confirm is disabled in production", 403, { reason: "PROD_DISABLED" });
    }

    console.info(`[demo.confirm] Marking order ${order.id} (${order.orderNumber}) as PAID — demo flow`);

    const updated = await db.order.update({
      where: { id: orderId },
      data: { paymentStatus: "PAID", status: "PAID" },
    });

    // Mark the most recent transaction as SUCCESS
    const latestTxn = order.transactions[0];
    if (latestTxn) {
      await db.transaction.update({
        where: { id: latestTxn.id },
        data: {
          status: "SUCCESS",
          rawPayload: JSON.stringify({ demo: true, confirmedAt: new Date().toISOString(), by: user.email }),
        },
      });
    }

    return ok({ order: updated, demo: true });
  } catch (e) {
    return handleApiError(e);
  }
}
