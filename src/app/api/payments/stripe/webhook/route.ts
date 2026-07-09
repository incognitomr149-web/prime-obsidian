import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, handleApiError } from "@/lib/api-response";
import { constructEvent } from "@/lib/services/stripe";
import { env } from "@/lib/env";
import Stripe from "stripe";

/**
 * POST /api/payments/stripe/webhook
 * Verifies signature with STRIPE_WEBHOOK_SECRET. If secret is a placeholder,
 * logs the request and returns 200 (don't crash).
 *
 * Body MUST be raw — we use req.text() (not req.json()).
 */
export async function POST(req: NextRequest) {
  try {
    const payload = await req.text();
    const signature = req.headers.get("stripe-signature") ?? "";

    // Placeholder webhook secret: log & return 200
    if (!env.STRIPE_WEBHOOK_SECRET || env.STRIPE_WEBHOOK_SECRET.includes("placeholder")) {
      console.warn("[stripe.webhook] STRIPE_WEBHOOK_SECRET is a placeholder — skipping verification.");
      return ok({ received: true, demo: true });
    }

    let event: Stripe.Event;
    try {
      event = await constructEvent(payload, signature);
    } catch (err) {
      console.error("[stripe.webhook] signature verification failed:", err);
      return ok({ received: false, error: "INVALID_SIGNATURE" }, 400);
    }

    switch (event.type) {
      case "payment_intent.succeeded": {
        const intent = event.data.object as Stripe.PaymentIntent;
        const orderId = intent.metadata?.orderId;
        if (orderId) {
          await db.order.update({
            where: { id: orderId },
            data: { paymentStatus: "PAID", status: "PAID" },
          });
          await db.transaction.updateMany({
            where: { orderId, provider: "STRIPE", providerTxnId: intent.id },
            data: { status: "SUCCESS", rawPayload: JSON.stringify(intent) },
          });
          console.info(`[stripe.webhook] order ${orderId} paid via Stripe`);
        }
        break;
      }
      case "payment_intent.payment_failed": {
        const intent = event.data.object as Stripe.PaymentIntent;
        const orderId = intent.metadata?.orderId;
        if (orderId) {
          await db.order.update({
            where: { id: orderId },
            data: { paymentStatus: "FAILED" },
          });
          await db.transaction.updateMany({
            where: { orderId, provider: "STRIPE", providerTxnId: intent.id },
            data: { status: "FAILED", rawPayload: JSON.stringify(intent) },
          });
          console.warn(`[stripe.webhook] order ${orderId} payment failed`);
        }
        break;
      }
      default:
        // ignore unhandled events
        break;
    }

    return ok({ received: true });
  } catch (e) {
    return handleApiError(e);
  }
}
