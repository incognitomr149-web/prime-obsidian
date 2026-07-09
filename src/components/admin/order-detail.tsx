"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  Loader2,
  Package,
  Truck,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { AdminPageHeader, AdminCard } from "@/components/admin/admin-page-header";
import { OrderStatusBadge, PaymentStatusBadge, StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { formatPrice, ORDER_STATUS, PAYMENT_STATUS } from "@/lib/constants";
import { cn } from "@/lib/utils";

type OrderDetailProps = {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    paymentMethod: string | null;
    subtotal: number;
    discount: number;
    tax: number;
    shipping: number;
    total: number;
    currency: string;
    couponCode: string | null;
    notes: string | null;
    createdAt: string;
    updatedAt: string;
    customer: { id: string; name: string; email: string; phone: string | null };
    shippingAddress: {
      fullName?: string; phone?: string; line1?: string; line2?: string;
      city?: string; state?: string; postalCode?: string; country?: string;
    } | null;
    items: {
      id: string; productName: string; productImage: string | null;
      variantName: string | null; unitPrice: number; quantity: number; lineTotal: number; productId: string;
    }[];
    transactions: {
      id: string; provider: string; providerTxnId: string | null;
      amount: number; status: string; createdAt: string;
    }[];
  };
};

const TIMELINE: { key: string; label: string; icon: any }[] = [
  { key: "PENDING", label: "Placed", icon: Clock },
  { key: "PAID", label: "Paid", icon: CreditCard },
  { key: "PROCESSING", label: "Processing", icon: Package },
  { key: "SHIPPED", label: "Shipped", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: CheckCircle2 },
];

export function OrderDetail({ order }: OrderDetailProps) {
  const router = useRouter();
  const [status, setStatus] = useState(order.status);
  const [payStatus, setPayStatus] = useState(order.paymentStatus);
  const [notes, setNotes] = useState(order.notes ?? "");
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingPay, setSavingPay] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);

  const timelineIndex = Math.max(0, TIMELINE.findIndex((t) => t.key === order.status));

  const patch = async (payload: Record<string, unknown>, label: string, busyKey: "status" | "pay" | "notes") => {
    const setters = { status: setSavingStatus, pay: setSavingPay, notes: setSavingNotes };
    setters[busyKey](true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || "Update failed");
      toast.success(label);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Could not update");
    } finally {
      setters[busyKey](false);
    }
  };

  const addr = order.shippingAddress;

  return (
    <div>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to orders
      </Link>

      <AdminPageHeader
        title={order.orderNumber}
        description={`Placed ${new Date(order.createdAt).toLocaleString("en-US")}`}
        actions={
          <div className="flex items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
        }
      />

      {/* Status timeline */}
      <AdminCard className="mb-6 p-5">
        <p className="mb-4 text-[10px] uppercase tracking-luxe text-white/45">Order lifecycle</p>
        <div className="relative flex items-center justify-between">
          <div className="absolute left-0 right-0 top-5 h-0.5 bg-white/10" />
          <div
            className="absolute left-0 top-5 h-0.5 bg-gradient-to-r from-[var(--obs-purple)] to-[var(--obs-pink)] transition-all"
            style={{ width: `${(timelineIndex / (TIMELINE.length - 1)) * 100}%` }}
          />
          {TIMELINE.map((t, i) => {
            const done = i <= timelineIndex;
            const Icon = t.icon;
            return (
              <div key={t.key} className="relative z-10 flex flex-col items-center gap-2">
                <div className={cn(
                  "grid h-10 w-10 place-items-center rounded-full ring-2 transition-colors",
                  done ? "bg-gradient-to-br from-[var(--obs-purple)] to-[var(--obs-pink)] text-white ring-[var(--obs-purple)]/40" : "bg-[#140d2e] text-white/35 ring-white/10",
                )}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className={cn("text-[11px] font-medium", done ? "text-white" : "text-white/40")}>{t.label}</span>
              </div>
            );
          })}
        </div>
      </AdminCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Left: items + totals */}
        <div className="space-y-4 lg:col-span-2">
          <AdminCard>
            <div className="border-b border-white/10 px-5 py-4">
              <p className="text-[10px] uppercase tracking-luxe text-white/45">Items</p>
              <p className="mt-0.5 text-xs text-white/55">{order.items.length} line item{order.items.length === 1 ? "" : "s"}</p>
            </div>
            <div className="overflow-x-auto scrollbar-luxe">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-white/5 text-left text-[10px] uppercase tracking-wide-luxe text-white/45">
                    <th className="px-5 py-3 font-semibold">Product</th>
                    <th className="px-5 py-3 text-right font-semibold">Unit price</th>
                    <th className="px-5 py-3 text-right font-semibold">Qty</th>
                    <th className="px-5 py-3 text-right font-semibold">Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((it) => (
                    <tr key={it.id} className="border-b border-white/5">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/5 ring-1 ring-white/10">
                            {it.productImage ? (
                              
                              <img src={it.productImage} alt={it.productName} className="h-full w-full object-cover" />
                            ) : (
                              <Package className="h-4 w-4 text-white/30" />
                            )}
                          </div>
                          <div>
                            <Link href={`/products/${it.productId}`} className="font-medium text-white hover:text-[#c9a8ff]">{it.productName}</Link>
                            {it.variantName ? <p className="text-[11px] text-white/40">{it.variantName}</p> : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right text-white/70">{formatPrice(it.unitPrice)}</td>
                      <td className="px-5 py-3 text-right text-white/70">{it.quantity}</td>
                      <td className="px-5 py-3 text-right font-medium text-white">{formatPrice(it.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-white/10 px-5 py-4">
              <dl className="ml-auto max-w-xs space-y-1.5 text-sm">
                <div className="flex justify-between text-white/55"><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
                {order.discount > 0 ? (
                  <div className="flex justify-between text-[var(--obs-pink)]">
                    <dt>Discount{order.couponCode ? ` · ${order.couponCode}` : ""}</dt>
                    <dd>−{formatPrice(order.discount)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between text-white/55"><dt>Tax</dt><dd>{formatPrice(order.tax)}</dd></div>
                <div className="flex justify-between text-white/55"><dt>Shipping</dt><dd>{order.shipping === 0 ? "Free" : formatPrice(order.shipping)}</dd></div>
                <div className="flex justify-between border-t border-white/10 pt-1.5 text-base font-semibold text-white">
                  <dt>Total</dt><dd>{formatPrice(order.total)}</dd>
                </div>
              </dl>
            </div>
          </AdminCard>

          {order.transactions.length > 0 ? (
            <AdminCard>
              <div className="border-b border-white/10 px-5 py-4">
                <p className="text-[10px] uppercase tracking-luxe text-white/45">Transactions</p>
              </div>
              <ul className="divide-y divide-white/5">
                {order.transactions.map((t) => (
                  <li key={t.id} className="flex items-center justify-between px-5 py-3 text-sm">
                    <div>
                      <p className="font-medium text-white">{t.provider}</p>
                      <p className="text-[11px] text-white/40">
                        {t.providerTxnId ? `Ref ${t.providerTxnId} · ` : ""}{new Date(t.createdAt).toLocaleString("en-US")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-white">{formatPrice(t.amount)}</span>
                      <StatusBadge tone={t.status === "SUCCESS" ? "emerald" : t.status === "FAILED" ? "rose" : "amber"}>{t.status}</StatusBadge>
                    </div>
                  </li>
                ))}
              </ul>
            </AdminCard>
          ) : null}

          <AdminCard className="p-5">
            <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Internal notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Atelier notes — not visible to the customer."
              className="mt-2 border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
            />
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                disabled={savingNotes || notes === (order.notes ?? "")}
                onClick={() => patch({ notes }, "Notes saved", "notes")}
                className="bg-white/10 text-white hover:bg-white/15"
              >
                {savingNotes ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                Save notes
              </Button>
            </div>
          </AdminCard>
        </div>

        {/* Right: customer + address + status controls */}
        <div className="space-y-4">
          <AdminCard className="p-5">
            <p className="mb-3 text-[10px] uppercase tracking-luxe text-white/45">Customer</p>
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--obs-blue)] to-[var(--obs-purple)] text-sm font-semibold text-white">
                {order.customer.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="font-medium text-white">{order.customer.name}</p>
                <a href={`mailto:${order.customer.email}`} className="mt-0.5 flex items-center gap-1.5 text-xs text-white/55 hover:text-white">
                  <Mail className="h-3 w-3" /> {order.customer.email}
                </a>
                {order.customer.phone ? (
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/55">
                    <Phone className="h-3 w-3" /> {order.customer.phone}
                  </p>
                ) : null}
              </div>
            </div>
          </AdminCard>

          <AdminCard className="p-5">
            <p className="mb-3 flex items-center gap-1.5 text-[10px] uppercase tracking-luxe text-white/45">
              <MapPin className="h-3.5 w-3.5" /> Shipping address
            </p>
            {addr ? (
              <address className="not-italic text-sm leading-relaxed text-white/75">
                {addr.fullName && <p className="font-medium text-white">{addr.fullName}</p>}
                <p>{addr.line1}</p>
                {addr.line2 ? <p>{addr.line2}</p> : null}
                <p>{[addr.city, addr.state, addr.postalCode].filter(Boolean).join(", ")}</p>
                {addr.country ? <p>{addr.country}</p> : null}
                {addr.phone ? <p className="mt-1 text-white/55">{addr.phone}</p> : null}
              </address>
            ) : (
              <p className="text-sm text-white/40">No shipping address on file.</p>
            )}
          </AdminCard>

          <AdminCard className="p-5">
            <p className="mb-3 text-[10px] uppercase tracking-luxe text-white/45">Status controls</p>
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-white/55">Order status</Label>
                <div className="mt-1.5 flex items-center gap-2">
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger className="border-white/10 bg-white/5 text-white"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ORDER_STATUS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    disabled={savingStatus || status === order.status}
                    onClick={() => patch({ status }, `Order marked ${status}`, "status")}
                    className="bg-gradient-to-r from-[var(--obs-purple)] to-[var(--obs-pink)] text-white hover:opacity-90"
                  >
                    {savingStatus ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Set"}
                  </Button>
                </div>
              </div>
              <div>
                <Label className="text-xs text-white/55">Payment status</Label>
                <div className="mt-1.5 flex items-center gap-2">
                  <Select value={payStatus} onValueChange={setPayStatus}>
                    <SelectTrigger className="border-white/10 bg-white/5 text-white"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PAYMENT_STATUS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    disabled={savingPay || payStatus === order.paymentStatus}
                    onClick={() => patch({ paymentStatus: payStatus }, `Payment marked ${payStatus}`, "pay")}
                    className="bg-white/10 text-white hover:bg-white/15"
                  >
                    {savingPay ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Set"}
                  </Button>
                </div>
              </div>
            </div>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}
