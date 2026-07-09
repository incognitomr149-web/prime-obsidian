"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/account/order-status-badge";
import { formatPrice } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

type OrderItem = {
  id: string;
  productName: string;
  productImage: string | null;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

type Order = {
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
  shippingAddress: string;
  billingAddress: string | null;
  notes: string | null;
  createdAt: string;
  items: OrderItem[];
};

type ApiResponse = { success: true; data: { order: Order } } | { success: false; error: string };

export function OrderDetail({ orderId }: { orderId: string }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["account", "orders", orderId],
    queryFn: async () => {
      const res = await fetch(`/api/orders/${orderId}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const json = (await res.json()) as ApiResponse;
      if (!json.success) throw new Error(json.error);
      return json.data.order;
    },
    retry: 1,
  });

  if (isLoading) return <OrderDetailSkeleton />;
  if (error) {
    return (
      <div className="rounded-2xl border border-dashed border-black/10 bg-white/50 p-10 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-amber-500" />
        <p className="mt-3 text-sm font-medium">Couldn&apos;t load this order</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {error instanceof Error ? error.message : "Unknown error"}
        </p>
        <Link href="/account/orders">
          <Button variant="outline" className="mt-4 rounded-full">
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to orders
          </Button>
        </Link>
      </div>
    );
  }
  if (!data) return null;

  let shippingAddress: Record<string, unknown> | null = null;
  try {
    shippingAddress = JSON.parse(data.shippingAddress);
  } catch {
    shippingAddress = null;
  }

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-luxe text-muted-foreground">
              Order
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">{data.orderNumber}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Placed{" "}
              {new Date(data.createdAt).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={data.status} />
            <PaymentStatusBadge status={data.paymentStatus} />
            {data.paymentMethod && (
              <span className="rounded-full bg-black/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide-luxe text-foreground/70">
                {data.paymentMethod}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm">
        <div className="border-b border-black/5 px-5 py-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide-luxe text-muted-foreground">
            Items
          </h3>
        </div>
        <ul className="divide-y divide-black/5">
          {data.items.map((item) => (
            <li key={item.id} className="flex items-center gap-4 p-4">
              <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[var(--obs-plum)]/10 to-[var(--obs-blue)]/5">
                {item.productImage ? (
                  <Image
                    src={item.productImage}
                    alt={item.productName}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-semibold">{item.productName}</p>
                {item.variantName && (
                  <p className="text-xs text-muted-foreground">{item.variantName}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  Qty {item.quantity} · {formatPrice(item.unitPrice, data.currency)}
                </p>
              </div>
              <div className="text-right text-sm font-semibold">
                {formatPrice(item.lineTotal, data.currency)}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Totals + address */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide-luxe text-muted-foreground">
            Summary
          </h3>
          <dl className="mt-4 space-y-2 text-sm">
            <Row label="Subtotal" value={formatPrice(data.subtotal, data.currency)} />
            {data.discount > 0 && (
              <Row
                label={`Discount${data.couponCode ? ` (${data.couponCode})` : ""}`}
                value={`−${formatPrice(data.discount, data.currency)}`}
                accent="text-emerald-700"
              />
            )}
            <Row label="Tax" value={formatPrice(data.tax, data.currency)} />
            <Row
              label="Shipping"
              value={data.shipping === 0 ? "Complimentary" : formatPrice(data.shipping, data.currency)}
            />
            <div className="mt-2 border-t border-black/5 pt-2">
              <Row
                label="Total"
                value={formatPrice(data.total, data.currency)}
                strong
              />
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide-luxe text-muted-foreground">
            Shipping address
          </h3>
          {shippingAddress ? (
            <address className="mt-4 text-sm not-italic text-foreground/80">
              <p className="font-medium text-foreground">
                {String(shippingAddress.fullName ?? "")}
              </p>
              <p>{String(shippingAddress.line1 ?? "")}</p>
              {shippingAddress.line2 ? <p>{String(shippingAddress.line2)}</p> : null}
              <p>
                {String(shippingAddress.city ?? "")}
                {shippingAddress.state ? `, ${String(shippingAddress.state)}` : ""}{" "}
                {String(shippingAddress.postalCode ?? "")}
              </p>
              <p>{String(shippingAddress.country ?? "")}</p>
              {shippingAddress.phone ? (
                <p className="mt-1 text-muted-foreground">{String(shippingAddress.phone)}</p>
              ) : null}
            </address>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">Address snapshot unavailable.</p>
          )}
          {data.notes && (
            <div className="mt-4 border-t border-black/5 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide-luxe text-muted-foreground">
                Notes
              </p>
              <p className="mt-1 text-sm text-foreground/80">{data.notes}</p>
            </div>
          )}
        </div>
      </div>

      <div className="pt-2">
        <Link href="/account/orders">
          <Button variant="outline" className="rounded-full">
            <ArrowLeft className="mr-1.5 h-4 w-4" /> All orders
          </Button>
        </Link>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  strong,
  accent,
}: {
  label: string;
  value: string;
  strong?: boolean;
  accent?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <dt className={strong ? "font-semibold text-foreground" : "text-muted-foreground"}>{label}</dt>
      <dd className={strong ? "text-base font-semibold text-foreground" : accent ?? "text-foreground"}>
        {value}
      </dd>
    </div>
  );
}

function OrderDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
      <div className="grid gap-6 md:grid-cols-2">
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading order…
      </div>
    </div>
  );
}
