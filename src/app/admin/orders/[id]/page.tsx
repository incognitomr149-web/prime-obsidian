import { notFound } from "next/navigation";
import { ensureAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { AdminShell } from "@/components/admin/admin-shell";
import { OrderDetail } from "@/components/admin/order-detail";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await ensureAdmin();
  const { id } = await params;

  const order = await db.order.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      items: { orderBy: { createdAt: "asc" } },
      transactions: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) notFound();

  let shippingAddress: any = null;
  try {
    shippingAddress = order.shippingAddress ? JSON.parse(order.shippingAddress) : null;
  } catch {
    shippingAddress = null;
  }

  return (
    <AdminShell>
      <OrderDetail
        order={{
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          paymentStatus: order.paymentStatus,
          paymentMethod: order.paymentMethod,
          subtotal: order.subtotal,
          discount: order.discount,
          tax: order.tax,
          shipping: order.shipping,
          total: order.total,
          currency: order.currency,
          couponCode: order.couponCode,
          notes: order.notes,
          createdAt: order.createdAt.toISOString(),
          updatedAt: order.updatedAt.toISOString(),
          customer: {
            id: order.user.id,
            name: order.user.name ?? order.user.email,
            email: order.user.email,
            phone: order.user.phone ?? null,
          },
          shippingAddress,
          items: order.items.map((it) => ({
            id: it.id,
            productName: it.productName,
            productImage: it.productImage,
            variantName: it.variantName,
            unitPrice: it.unitPrice,
            quantity: it.quantity,
            lineTotal: it.lineTotal,
            productId: it.productId,
          })),
          transactions: order.transactions.map((t) => ({
            id: t.id,
            provider: t.provider,
            providerTxnId: t.providerTxnId,
            amount: t.amount,
            status: t.status,
            createdAt: t.createdAt.toISOString(),
          })),
        }}
      />
    </AdminShell>
  );
}
