import { ensureAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { AdminShell } from "@/components/admin/admin-shell";
import { CouponsManager } from "@/components/admin/coupons-manager";

export const dynamic = "force-dynamic";

export type AdminCouponRow = {
  id: string;
  code: string;
  description: string | null;
  type: string;
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  startsAt: string;
  expiresAt: string | null;
  createdAt: string;
};

export default async function AdminCouponsPage() {
  await ensureAdmin();

  const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });

  const rows: AdminCouponRow[] = coupons.map((c) => ({
    id: c.id,
    code: c.code,
    description: c.description,
    type: c.type,
    value: c.value,
    minOrder: c.minOrder,
    maxDiscount: c.maxDiscount,
    usageLimit: c.usageLimit,
    usedCount: c.usedCount,
    isActive: c.isActive,
    startsAt: c.startsAt.toISOString(),
    expiresAt: c.expiresAt?.toISOString() ?? null,
    createdAt: c.createdAt.toISOString(),
  }));

  return (
    <AdminShell>
      <CouponsManager rows={rows} />
    </AdminShell>
  );
}
