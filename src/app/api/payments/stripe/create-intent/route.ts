import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ok, fail, zodError, handleApiError, notFound } from "@/lib/api-response";
import { z } from "zod";
import { createPaymentIntent, PaymentNotConfiguredError } from "@/lib/services/stripe";
import { isStripeConfigured, env } from "@/lib/env";

const schema = z.object({ orderId: z.string().min(1) });

/**
 * POST /api/payments/stripe/create-intent
 * Creates (or refreshes) a PaymentIntent for an existing order.
 * Stores intent id on the order's most recent STRIPE Transaction.
 * Returns clientSecret so the frontend can confirm card payment.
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
    if (!isStripeConfigured()) return fail("Stripe not configured", 503, { reason: "NOT_CONFIGURED" });

    try {
      const intent = await createPaymentIntent({
        amount: order.total,
        currency: env.STRIPE_CURRENCY,
        metadata: { orderId: order.id, orderNumber: order.orderNumber, userId: user.id },
        description: `OBSIDIAN order ${order.orderNumber}`,
        receiptEmail: user.email,
      });
      // Update the latest STRIPE transaction
      const txn = order.transactions.find((t) => t.provider === "STRIPE");
      if (txn) {
        await db.transaction.update({
          where: { id: txn.id },
          data: { providerTxnId: intent.id, rawPayload: JSON.stringify({ intentId: intent.id }) },
        });
      } else {
        await db.transaction.create({
          data: {
            orderId: order.id,
            provider: "STRIPE",
            providerTxnId: intent.id,
            amount: order.total,
            currency: env.STRIPE_CURRENCY.toUpperCase(),
            status: "PENDING",
            rawPayload: JSON.stringify({ intentId: intent.id }),
          },
        });
      }
      return ok({ clientSecret: intent.clientSecret, intentId: intent.id });
    } catch (e) {
      if (e instanceof PaymentNotConfiguredError) {
        return fail("Stripe not configured", 503, { reason: "NOT_CONFIGURED" });
      }
      throw e;
    }
  } catch (e) {
    return handleApiError(e);
  }
}
