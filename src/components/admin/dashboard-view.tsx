"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from "recharts";
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Users,
  Package,
  AlertTriangle,
  ArrowUpRight,
  Loader2,
} from "lucide-react";
import { AdminPageHeader, AdminCard } from "@/components/admin/admin-page-header";
import { StatCard } from "@/components/admin/stat-card";
import { ChartCard, ChartTooltip, CHART_COLORS } from "@/components/admin/chart-card";
import { StatusBadge, OrderStatusBadge, PaymentStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { formatPrice, formatPriceCompact } from "@/lib/constants";
import { cn } from "@/lib/utils";

type Initial = {
  period: string;
  kpis: {
    totalRevenue: number; totalOrders: number; aov: number;
    totalUsers: number; totalProducts: number; lowStockCount: number;
    revenuePeriod: number; revenueDelta: number | null; ordersDelta: number | null;
  };
  revenueSeries: { date: string; label: string; revenue: number; orders: number }[];
  ordersByStatus: { status: string; count: number }[];
  topProducts: { id: string; name: string; revenue: number; units: number }[];
  recentOrders: {
    id: string; orderNumber: string; customer: string; total: number;
    status: string; paymentStatus: string; itemsCount: number; createdAt: string;
  }[];
  lowStock: {
    id: string; name: string; slug: string; sku: string;
    stock: number; threshold: number; image: string | null;
  }[];
};

const PERIODS = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
];

const STATUS_COLORS: Record<string, string> = {
  PENDING: CHART_COLORS.gold,
  PAID: CHART_COLORS.emerald,
  PROCESSING: CHART_COLORS.blue,
  SHIPPED: CHART_COLORS.purple,
  DELIVERED: CHART_COLORS.emerald,
  CANCELLED: CHART_COLORS.pink,
  REFUNDED: CHART_COLORS.slate,
};

export function DashboardView({ adminName, initial }: { adminName: string; initial: Initial }) {
  const [period, setPeriod] = useState(initial.period);
  const [data, setData] = useState<Initial>(initial);
  const [loading, setLoading] = useState(false);

  const refetch = useCallback(async (p: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/stats?period=${p}`, { credentials: "same-origin" });
      const json = await res.json();
      if (json.success) setData(json.data as Initial);
    } catch {
      /* keep existing */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (period === initial.period) return;
    refetch(period);
  }, [period, refetch, initial.period]);

  const k = data.kpis;

  return (
    <div>
      <AdminPageHeader
        title="Atelier Console"
        description={`Welcome back, ${adminName.split("@")[0]}. Here is your house overview.`}
        actions={
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  period === p.value ? "bg-white/10 text-white" : "text-white/50 hover:text-white",
                )}
              >
                {p.label}
              </button>
            ))}
            {loading ? <Loader2 className="ml-1 h-3.5 w-3.5 animate-spin text-white/40" /> : null}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total Revenue" value={formatPrice(k.totalRevenue)} delta={k.revenueDelta} icon={DollarSign} accent="emerald" hint={formatPrice(k.revenuePeriod) + " this period"} />
        <StatCard label="Orders" value={k.totalOrders.toLocaleString()} delta={k.ordersDelta} icon={ShoppingBag} accent="purple" />
        <StatCard label="Avg Order Value" value={formatPrice(k.aov)} icon={TrendingUp} accent="gold" hint="paid orders, period" />
        <StatCard label="Customers" value={k.totalUsers.toLocaleString()} icon={Users} accent="blue" />
        <StatCard label="Products" value={k.totalProducts.toLocaleString()} icon={Package} accent="pink" />
        <StatCard label="Low Stock" value={k.lowStockCount.toLocaleString()} icon={AlertTriangle} accent="gold" hint={k.lowStockCount > 0 ? "needs attention" : "all healthy"} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard
          title="Revenue over time"
          subtitle={`Paid orders · last ${data.period}`}
          className="xl:col-span-2"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CHART_COLORS.purple} stopOpacity={0.5} />
                    <stop offset="100%" stopColor={CHART_COLORS.purple} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "rgba(255,255,255,0.45)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tick={{ fill: "rgba(255,255,255,0.45)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  tickFormatter={(v) => formatPriceCompact(Number(v))}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: "rgba(255,255,255,0.15)" }} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke={CHART_COLORS.purple}
                  strokeWidth={2}
                  fill="url(#revGrad)"
                  dot={false}
                  activeDot={{ r: 4, fill: CHART_COLORS.pink }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Orders by status" subtitle="All-time distribution">
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.ordersByStatus} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="status" tick={{ fill: "rgba(255,255,255,0.45)", fontSize: 10 }} tickLine={false} axisLine={false} interval={0} angle={-20} textAnchor="end" height={48} />
                <YAxis tick={{ fill: "rgba(255,255,255,0.45)", fontSize: 11 }} tickLine={false} axisLine={false} width={32} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <Bar dataKey="count" name="Orders" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {data.ordersByStatus.map((s) => (
                    <Cell key={s.status} fill={STATUS_COLORS[s.status] ?? CHART_COLORS.slate} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard title="Top products" subtitle="By revenue · period">
          <ul className="space-y-3">
            {data.topProducts.length === 0 ? (
              <li className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-white/40">
                No paid orders in this period yet.
              </li>
            ) : (
              data.topProducts.map((p, i) => {
                const max = data.topProducts[0].revenue || 1;
                return (
                  <li key={p.id} className="group">
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white/5 text-[11px] font-semibold text-white/55 ring-1 ring-white/10">
                          {i + 1}
                        </span>
                        <Link href={`/products/${p.id}`} className="truncate text-sm text-white/85 hover:text-white" title={p.name}>
                          {p.name}
                        </Link>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-white">{formatPrice(p.revenue)}</span>
                    </div>
                    <div className="ml-8 h-1.5 overflow-hidden rounded-full bg-white/5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[var(--obs-purple)] to-[var(--obs-pink)]"
                        style={{ width: `${Math.max(6, (p.revenue / max) * 100)}%` }}
                      />
                    </div>
                    <p className="ml-8 mt-1 text-[11px] text-white/40">{p.units} units sold</p>
                  </li>
                );
              })
            )}
          </ul>
        </ChartCard>

        <AdminCard className="xl:col-span-2">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div>
              <p className="text-[10px] uppercase tracking-luxe text-white/45">Recent orders</p>
              <p className="mt-0.5 text-xs text-white/55">Latest activity across the house</p>
            </div>
            <Link href="/admin/orders">
              <Button variant="ghost" size="sm" className="text-white/60 hover:bg-white/5 hover:text-white">
                View all <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
          <div className="overflow-x-auto scrollbar-luxe">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-white/5 text-left text-[10px] uppercase tracking-wide-luxe text-white/45">
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Items</th>
                  <th className="px-5 py-3 font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Payment</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-white/40">No orders yet.</td>
                  </tr>
                ) : (
                  data.recentOrders.map((o) => (
                    <tr key={o.id} className="border-b border-white/5 transition-colors hover:bg-white/5">
                      <td className="px-5 py-3">
                        <Link href={`/admin/orders/${o.id}`} className="font-medium text-white hover:text-[#c9a8ff]">
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-white/75">{o.customer}</td>
                      <td className="px-5 py-3 text-white/65">{o.itemsCount}</td>
                      <td className="px-5 py-3 font-medium text-white">{formatPrice(o.total)}</td>
                      <td className="px-5 py-3"><OrderStatusBadge status={o.status} /></td>
                      <td className="px-5 py-3"><PaymentStatusBadge status={o.paymentStatus} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </AdminCard>
      </div>

      <div className="mt-6">
        <AdminCard>
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[var(--obs-gold)]" />
              <div>
                <p className="text-[10px] uppercase tracking-luxe text-white/45">Low stock alerts</p>
                <p className="mt-0.5 text-xs text-white/55">Products at or below their reorder threshold</p>
              </div>
            </div>
            <StatusBadge tone={data.lowStock.length > 0 ? "gold" : "emerald"}>
              {data.lowStock.length} item{data.lowStock.length === 1 ? "" : "s"}
            </StatusBadge>
          </div>
          {data.lowStock.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-white/40">
              All products are above their low-stock threshold. Healthy inventory.
            </div>
          ) : (
            <ul className="divide-y divide-white/5">
              {data.lowStock.map((p) => (
                <li key={p.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/5 ring-1 ring-white/10">
                    {p.image ? (
                      
                      <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <Package className="h-4 w-4 text-white/30" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link href={`/products/${p.slug}`} className="block truncate text-sm font-medium text-white hover:text-[#c9a8ff]" title={p.name}>
                      {p.name}
                    </Link>
                    <p className="text-[11px] text-white/40">SKU {p.sku}</p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className="text-[10px] uppercase tracking-wide-luxe text-white/35">Stock</p>
                    <p className={cn("text-sm font-semibold", p.stock === 0 ? "text-[var(--obs-pink)]" : "text-[var(--obs-gold)]")}>
                      {p.stock} left
                    </p>
                  </div>
                  <div className="hidden text-right md:block">
                    <p className="text-[10px] uppercase tracking-wide-luxe text-white/35">Threshold</p>
                    <p className="text-sm text-white/55">{p.threshold}</p>
                  </div>
                  <Link href="/admin/products">
                    <Button size="sm" variant="ghost" className="text-white/55 hover:bg-white/5 hover:text-white">
                      Restock
                    </Button>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
