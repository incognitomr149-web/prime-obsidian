import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ok, fail, zodError, handleApiError, notFound } from "@/lib/api-response";
import { checkoutSchema } from "@/lib/validation";
import {
  computeTotals,
  computeCouponDiscount,
  generateOrderNumber,
  subtotalFromItems,
  round2,
} from "@/lib/services/pricing";
import { isStripeConfigured, isBkashConfigured, env } from "@/lib/env";
import { createPaymentIntent, PaymentNotConfiguredError } from "@/lib/services/stripe";
import { createPayment as createBkashPayment } from "@/lib/services/bkash";

/**
 * POST /api/checkout
 * Auth required. Validates checkoutSchema. Computes totals server-side,
 * creates Order + OrderItems + Transaction, and initiates payment.
 *
 * Degrades gracefully if payment providers are placeholders:
 *  - If STRIPE chosen & configured: create PaymentIntent, return clientSecret
 *  - If STRIPE chosen & NOT configured: return demo: true (no payment intent)
 *  - If BKASH chosen & configured: create bkash payment, return bkashURL + paymentID
 *  - If BKASH chosen & NOT configured: return demo: true with a fake "pay" link
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const { shippingAddress, billingAddress, paymentMethod, couponCode, notes } = parsed.data;

    // ── Load cart ─────────────────────────────────────────────
    const cart = await db.cart.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                isActive: true,
                stock: true,
                images: { select: { url: true }, take: 1 },
                variants: { select: { id: true, name: true, value: true } },
              },
            },
          },
        },
      },
    });
    if (!cart || cart.items.length === 0) return fail("Cart is empty", 400, { reason: "EMPTY_CART" });

    // ── Validate stock & items ────────────────────────────────
    for (const item of cart.items) {
      if (!item.product.isActive) return fail(`Product ${item.product.name} is no longer available`, 400);
      if (item.product.stock < item.quantity) return fail(`Insufficient stock for ${item.product.name}`, 400, { reason: "STOCK" });
    }

    // ── Compute subtotal server-side ──────────────────────────
    const subtotal = subtotalFromItems(cart.items);

    // ── Validate & apply coupon ───────────────────────────────
    let discount = 0;
    let appliedCouponCode: string | null = null;
    if (couponCode) {
      const coupon = await db.coupon.findFirst({
        where: { code: couponCode.toUpperCase() },
      });
      if (!coupon || !coupon.isActive) return fail("Invalid coupon", 400, { reason: "COUPON_INVALID" });
      discount = computeCouponDiscount(coupon, subtotal);
      if (discount <= 0)
        return fail("Coupon does not apply to this order", 400, { reason: "COUPON_NOT_APPLICABLE" });
      appliedCouponCode = coupon.code;
    }

    const totals = computeTotals({ subtotal, discount, couponCode: appliedCouponCode });

    // ── Persist shipping address for the user (if not present) ──
    // We also create a JSON snapshot on the order itself.
    const shippingSnapshot = JSON.stringify(shippingAddress);
    const billingSnapshot = billingAddress ? JSON.stringify(billingAddress) : null;

    // Optionally save the shipping address for the user (skip if they already have it identical)
    const existingAddress = await db.address.findFirst({
      where: {
        userId: user.id,
        line1: shippingAddress.line1,
        city: shippingAddress.city,
        postalCode: shippingAddress.postalCode,
      },
    });
    if (!existingAddress) {
      await db.address.create({
        data: { ...shippingAddress, userId: user.id, isDefault: false },
      });
    }

    // ── Create order + items + transaction ────────────────────
    const orderNumber = generateOrderNumber();
    const order = await db.order.create({
      data: {
        orderNumber,
        userId: user.id,
        status: "PENDING",
        paymentStatus: "UNPAID",
        paymentMethod,
        subtotal: totals.subtotal,
        discount: totals.discount,
        tax: totals.tax,
        shipping: totals.shipping,
        total: totals.total,
        couponCode: appliedCouponCode,
        shippingAddress: shippingSnapshot,
        billingAddress: billingSnapshot,
        notes,
        items: {
          create: cart.items.map((item) => {
            const variant = item.variantId
              ? item.product.variants.find((v) => v.id === item.variantId)
              : null;
            const variantName = variant ? `${variant.name}: ${variant.value}` : null;
            return {
              productId: item.productId,
              productName: item.product.name,
              productImage: item.product.images[0]?.url ?? null,
              variantName,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              lineTotal: round2(item.unitPrice * item.quantity),
            };
          }),
        },
        transactions: {
          create: {
            provider: paymentMethod,
            amount: totals.total,
            currency: env.STRIPE_CURRENCY.toUpperCase(),
            status: "PENDING",
          },
        },
      },
      include: { items: true, transactions: true },
    });

    const transaction = order.transactions[0];

    // ── Decrement stock + increment coupon usage (best-effort) ──
    await Promise.all(
      cart.items.map((item) =>
        db.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        }),
      ),
    );
    if (appliedCouponCode) {
      await db.coupon.updateMany({
        where: { code: appliedCouponCode },
        data: { usedCount: { increment: 1 } },
      });
    }

    // ── Clear cart ─────────────────────────────────────────────
    await db.cartItem.deleteMany({ where: { cartId: cart.id } });
    await db.cart.update({ where: { id: cart.id }, data: { couponCode: null } });

    // ── Initiate payment ───────────────────────────────────────
    if (paymentMethod === "STRIPE") {
      if (!isStripeConfigured()) {
        // Demo mode: keep order PENDING/UNPAID. Frontend will redirect to demo-confirm.
        return ok({
          orderId: order.id,
          orderNumber: order.orderNumber,
          payment: { provider: "STRIPE", demo: true },
          demo: true,
          totals,
        });
      }
      try {
        const intent = await createPaymentIntent({
          amount: totals.total,
          currency: env.STRIPE_CURRENCY,
          metadata: { orderId: order.id, orderNumber: order.orderNumber, userId: user.id },
          description: `OBSIDIAN order ${order.orderNumber}`,
          receiptEmail: user.email,
        });
        await db.transaction.update({
          where: { id: transaction.id },
          data: { providerTxnId: intent.id, rawPayload: JSON.stringify({ intentId: intent.id }) },
        });
        return ok({
          orderId: order.id,
          orderNumber: order.orderNumber,
          payment: { provider: "STRIPE", clientSecret: intent.clientSecret, intentId: intent.id },
          totals,
        });
      } catch (e) {
        if (e instanceof PaymentNotConfiguredError) {
          return ok({
            orderId: order.id,
            orderNumber: order.orderNumber,
            payment: { provider: "STRIPE", demo: true },
            demo: true,
            totals,
          });
        }
        throw e;
      }
    }

    if (paymentMethod === "BKASH") {
      if (!isBkashConfigured()) {
        // Demo mode
        return ok({
          orderId: order.id,
          orderNumber: order.orderNumber,
          payment: { provider: "BKASH", demo: true, payUrl: `/account/orders/${order.id}?demo=1` },
          demo: true,
          totals,
        });
      }
      try {
        const bkash = await createBkashPayment({
          amount: totals.total,
          orderId: order.orderNumber,
          reference: user.email,
        });
        await db.transaction.update({
          where: { id: transaction.id },
          data: { providerTxnId: bkash.paymentID, rawPayload: JSON.stringify(bkash) },
        });
        return ok({
          orderId: order.id,
          orderNumber: order.orderNumber,
          payment: { provider: "BKASH", paymentID: bkash.paymentID, bkashURL: bkash.bkashURL },
          totals,
        });
      } catch (e) {
        if (e instanceof PaymentNotConfiguredError) {
          return ok({
            orderId: order.id,
            orderNumber: order.orderNumber,
            payment: { provider: "BKASH", demo: true, payUrl: `/account/orders/${order.id}?demo=1` },
            demo: true,
            totals,
          });
        }
        throw e;
      }
    }

    return fail("Unsupported payment method", 400);
  } catch (e) {
    return handleApiError(e);
  }
}
