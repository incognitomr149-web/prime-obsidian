import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ok, fail, zodError, handleApiError, notFound } from "@/lib/api-response";
import { z } from "zod";
import { executePayment, PaymentNotConfiguredError } from "@/lib/services/bkash";
import { isBkashConfigured } from "@/lib/env";

const schema = z.object({ paymentID: z.string().min(1) });

/**
 * POST /api/payments/bkash/execute
 * Manually execute a bKash payment given a paymentID (for testing/retry).
 * Updates the order to PAID on success.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = schema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const { paymentID } = parsed.data;

    const txn = await db.transaction.findFirst({
      where: { provider: "BKASH", providerTxnId: paymentID },
      include: { order: true },
    });
    if (!txn) return notFound("Transaction not found");
    if (txn.order.userId !== user.id && user.role !== "ADMIN") return fail("Forbidden", 403);
    if (!isBkashConfigured()) return fail("bKash not configured", 503, { reason: "NOT_CONFIGURED" });

    try {
      const result = await executePayment(paymentID);
      const isSuccess =
        result.transactionStatus === "Completed" || result.statusCode === "0000";
      if (isSuccess) {
        await db.order.update({
          where: { id: txn.orderId },
          data: { paymentStatus: "PAID", status: "PAID" },
        });
        await db.transaction.update({
          where: { id: txn.id },
          data: { status: "SUCCESS", rawPayload: JSON.stringify(result) },
        });
        return ok({ paid: true, result });
      }
      await db.transaction.update({
        where: { id: txn.id },
        data: { status: "FAILED", rawPayload: JSON.stringify(result) },
      });
      return ok({ paid: false, result });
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
