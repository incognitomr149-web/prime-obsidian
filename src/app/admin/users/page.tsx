import { ensureAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { AdminShell } from "@/components/admin/admin-shell";
import { UsersManager } from "@/components/admin/users-manager";

export const dynamic = "force-dynamic";

export type AdminUserRow = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  avatarUrl: string | null;
  ordersCount: number;
  totalSpent: number;
  emailVerified: string | null;
  createdAt: string;
};

export default async function AdminUsersPage() {
  const admin = await ensureAdmin();

  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true, name: true, email: true, role: true, avatarUrl: true,
      emailVerified: true, createdAt: true,
      orders: { where: { paymentStatus: "PAID" }, select: { total: true } },
    },
  });

  const rows: AdminUserRow[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    avatarUrl: u.avatarUrl,
    ordersCount: u.orders.length,
    totalSpent: u.orders.reduce((s, o) => s + o.total, 0),
    emailVerified: u.emailVerified?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
  }));

  return (
    <AdminShell>
      <UsersManager rows={rows} currentAdminId={admin.id} />
    </AdminShell>
  );
}
