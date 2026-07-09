import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { executePayment, queryPayment, PaymentNotConfiguredError } from "@/lib/services/bkash";
import { isBkashConfigured } from "@/lib/env";

/**
 * GET /api/payments/bkash/callback
 * bKash redirects here with `paymentID` + `status`. If success, execute the
 * payment and redirect to the order detail page with ?paid=1 (or ?paid=0).
 *
 * If bKash not configured (placeholder), redirect to order detail with demo=1.
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const paymentID = params.get("paymentID");
  const status = params.get("status");

  if (!paymentID) {
    return NextResponse.redirect(new URL("/account/orders?error=bkash_missing", req.nextUrl.origin));
  }

  // Find the transaction by providerTxnId
  const txn = await db.transaction.findFirst({
    where: { provider: "BKASH", providerTxnId: paymentID },
    include: { order: true },
  });
  if (!txn) {
    return NextResponse.redirect(new URL("/account/orders?error=bkash_not_found", req.nextUrl.origin));
  }

  // Not configured — demo success
  if (!isBkashConfigured()) {
    await db.order.update({
      where: { id: txn.orderId },
      data: { paymentStatus: "PAID", status: "PAID" },
    });
    await db.transaction.update({
      where: { id: txn.id },
      data: { status: "SUCCESS", rawPayload: JSON.stringify({ demo: true, paymentID, status }) },
    });
    return NextResponse.redirect(
      new URL(`/account/orders/${txn.orderId}?paid=1&demo=1`, req.nextUrl.origin),
    );
  }

  // Only execute if status indicates success
  if (status !== "success" && status !== "Success") {
    await db.order.update({
      where: { id: txn.orderId },
      data: { paymentStatus: "FAILED" },
    });
    await db.transaction.update({
      where: { id: txn.id },
      data: { status: "FAILED", rawPayload: JSON.stringify({ status, paymentID }) },
    });
    return NextResponse.redirect(
      new URL(`/account/orders/${txn.orderId}?paid=0`, req.nextUrl.origin),
    );
  }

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
      return NextResponse.redirect(
        new URL(`/account/orders/${txn.orderId}?paid=1`, req.nextUrl.origin),
      );
    }
    await db.transaction.update({
      where: { id: txn.id },
      data: { status: "FAILED", rawPayload: JSON.stringify(result) },
    });
    return NextResponse.redirect(
      new URL(`/account/orders/${txn.orderId}?paid=0`, req.nextUrl.origin),
    );
  } catch (e) {
    if (e instanceof PaymentNotConfiguredError) {
      // fall through to demo
      await db.order.update({
        where: { id: txn.orderId },
        data: { paymentStatus: "PAID", status: "PAID" },
      });
      await db.transaction.update({
        where: { id: txn.id },
        data: { status: "SUCCESS", rawPayload: JSON.stringify({ demo: true, paymentID, status }) },
      });
      return NextResponse.redirect(
        new URL(`/account/orders/${txn.orderId}?paid=1&demo=1`, req.nextUrl.origin),
      );
    }
    // Try to query payment status for diagnostics
    try {
      const query = await queryPayment(paymentID);
      await db.transaction.update({
        where: { id: txn.id },
        data: { rawPayload: JSON.stringify({ error: String(e), query }) },
      });
    } catch {
      // ignore
    }
    return NextResponse.redirect(
      new URL(`/account/orders/${txn.orderId}?paid=0`, req.nextUrl.origin),
    );
  }
}
