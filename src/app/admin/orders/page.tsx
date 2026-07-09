import { ensureAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { AdminShell } from "@/components/admin/admin-shell";
import { OrdersManager } from "@/components/admin/orders-manager";

export const dynamic = "force-dynamic";

export type AdminOrderRow = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  total: number;
  itemsCount: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  createdAt: string;
};

export default async function AdminOrdersPage() {
  await ensureAdmin();

  const orders = await db.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true, email: true } },
      _count: { select: { items: true } },
    },
    take: 500,
  });

  const rows: AdminOrderRow[] = orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: o.user?.name ?? "—",
    customerEmail: o.user?.email ?? "—",
    total: o.total,
    itemsCount: o._count.items,
    status: o.status,
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    createdAt: o.createdAt.toISOString(),
  }));

  return (
    <AdminShell>
      <OrdersManager rows={rows} />
    </AdminShell>
  );
}
