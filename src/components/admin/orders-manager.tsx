"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ShoppingCart, Search, ArrowUpRight, Loader2 } from "lucide-react";
import { AdminPageHeader, AdminCard } from "@/components/admin/admin-page-header";
import { OrderStatusBadge, PaymentStatusBadge, StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatPrice } from "@/lib/constants";
import { ORDER_STATUS } from "@/lib/constants";
import type { AdminOrderRow } from "@/app/admin/orders/page";
import { cn } from "@/lib/utils";

export function OrdersManager({ rows }: { rows: AdminOrderRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [payStatus, setPayStatus] = useState("all");
  const [updating, setUpdating] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !`${r.orderNumber} ${r.customerName} ${r.customerEmail}`.toLowerCase().includes(q)) return false;
      if (status !== "all" && r.status !== status) return false;
      if (payStatus !== "all" && r.paymentStatus !== payStatus) return false;
      return true;
    });
  }, [rows, query, status, payStatus]);

  const updateStatus = async (id: string, newStatus: string) => {
    setUpdating(id);
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || "Update failed");
      toast.success(`Order marked ${newStatus}`);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Could not update order");
    } finally {
      setUpdating(null);
      setDraftStatus((d) => { const n = { ...d }; delete n[id]; return n; });
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Orders"
        description={`${rows.length} order${rows.length === 1 ? "" : "s"} across the house`}
        icon={ShoppingCart}
      />

      <AdminCard className="mb-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by order #, customer name or email…"
              className="border-white/10 bg-white/5 pl-9 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-44 border-white/10 bg-white/5 text-white"><SelectValue placeholder="Order status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {ORDER_STATUS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={payStatus} onValueChange={setPayStatus}>
            <SelectTrigger className="w-40 border-white/10 bg-white/5 text-white"><SelectValue placeholder="Payment" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All payments</SelectItem>
              <SelectItem value="UNPAID">Unpaid</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="PAID">Paid</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
              <SelectItem value="REFUNDED">Refunded</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </AdminCard>

      <AdminCard>
        <div className="overflow-x-auto scrollbar-luxe">
          <table className="w-full min-w-[920px] text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-[10px] uppercase tracking-wide-luxe text-white/45">
                <th className="px-4 py-3 font-semibold">Order</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 text-right font-semibold">Items</th>
                <th className="px-4 py-3 text-right font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Payment</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Update</th>
                <th className="px-4 py-3 text-right font-semibold">View</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-white/40">No orders match your filters.</td></tr>
              ) : (
                filtered.map((o) => {
                  const current = draftStatus[o.id] ?? o.status;
                  return (
                    <tr key={o.id} className="border-b border-white/5 transition-colors hover:bg-white/5">
                      <td className="px-4 py-3">
                        <Link href={`/admin/orders/${o.id}`} className="font-medium text-white hover:text-[#c9a8ff]">{o.orderNumber}</Link>
                        {o.paymentMethod ? (
                          <span className="mt-0.5 block text-[11px] text-white/35">{o.paymentMethod}</span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-white/85">{o.customerName}</p>
                        <p className="text-[11px] text-white/40">{o.customerEmail}</p>
                      </td>
                      <td className="px-4 py-3 text-white/65">
                        {new Date(o.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </td>
                      <td className="px-4 py-3 text-right text-white/75">{o.itemsCount}</td>
                      <td className="px-4 py-3 text-right font-medium text-white">{formatPrice(o.total)}</td>
                      <td className="px-4 py-3"><PaymentStatusBadge status={o.paymentStatus} /></td>
                      <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Select value={current} onValueChange={(v) => setDraftStatus((d) => ({ ...d, [o.id]: v }))}>
                            <SelectTrigger className="h-8 w-32 border-white/10 bg-white/5 text-xs text-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {ORDER_STATUS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={updating === o.id || current === o.status}
                            onClick={() => updateStatus(o.id, current)}
                            className="h-8 px-2 text-white/55 hover:bg-white/5 hover:text-white"
                          >
                            {updating === o.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Save"}
                          </Button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/admin/orders/${o.id}`}>
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-white/55 hover:bg-white/5 hover:text-white">
                            <ArrowUpRight className="h-4 w-4" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > 0 ? (
          <div className="border-t border-white/10 px-4 py-3 text-[11px] text-white/40">
            Showing {filtered.length} of {rows.length} orders
          </div>
        ) : null}
      </AdminCard>
    </div>
  );
}
