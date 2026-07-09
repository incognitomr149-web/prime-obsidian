import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ok, fail, zodError, handleApiError, notFound } from "@/lib/api-response";
import { z } from "zod";
import { createPayment, PaymentNotConfiguredError } from "@/lib/services/bkash";
import { isBkashConfigured, env } from "@/lib/env";

const schema = z.object({ orderId: z.string().min(1) });

/**
 * POST /api/payments/bkash/create
 * Grants bKash token, creates payment, returns bkashURL + paymentID.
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
    if (!isBkashConfigured()) return fail("bKash not configured", 503, { reason: "NOT_CONFIGURED" });

    try {
      const callbackUrl = `${env.APP_URL}/api/payments/bkash/callback`;
      const result = await createPayment({
        amount: order.total,
        orderId: order.orderNumber,
        reference: user.email,
        callbackUrl,
      });

      const txn = order.transactions.find((t) => t.provider === "BKASH");
      if (txn) {
        await db.transaction.update({
          where: { id: txn.id },
          data: { providerTxnId: result.paymentID, rawPayload: JSON.stringify(result) },
        });
      } else {
        await db.transaction.create({
          data: {
            orderId: order.id,
            provider: "BKASH",
            providerTxnId: result.paymentID,
            amount: order.total,
            currency: "BDT",
            status: "PENDING",
            rawPayload: JSON.stringify(result),
          },
        });
      }
      return ok({ paymentID: result.paymentID, bkashURL: result.bkashURL });
    } catch (e) {
      if (e instanceof PaymentNotConfiguredError) {
        return fail("bKash not configured", 503, { reason: "NOT_CONFIGURED" });
      }
      throw e;
    }
  } catch (e) {
    return handleApiError(e);
  }
}
