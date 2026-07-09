"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Package, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/account/order-status-badge";
import { formatPrice } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  total: number;
  currency: string;
  createdAt: string;
  items: { id: string; productName: string; quantity: number }[];
};

type ApiResponse = { success: true; data: { orders: Order[] } } | { success: false; error: string };

export function OrdersList() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["account", "orders"],
    queryFn: async () => {
      const res = await fetch("/api/orders", { credentials: "include" });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const json = (await res.json()) as ApiResponse;
      if (!json.success) throw new Error(json.error);
      return json.data.orders;
    },
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-dashed border-black/10 bg-white/50 p-10 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-amber-500" />
        <p className="mt-3 text-sm font-medium">Orders are loading</p>
        <p className="mt-1 text-xs text-muted-foreground">
          The orders service is still warming up. Please check back in a moment.
        </p>
        <p className="mt-3 text-[11px] text-muted-foreground/70">
          {error instanceof Error ? error.message : "Unknown error"}
        </p>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-black/10 bg-white/50 p-10 text-center">
        <Package className="mx-auto h-8 w-8 text-muted-foreground/50" />
        <p className="mt-3 text-sm font-medium">No orders yet</p>
        <p className="mt-1 text-xs text-muted-foreground">
          When you place your first order it will appear here.
        </p>
        <Link
          href="/products"
          className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-xs font-medium uppercase tracking-wide-luxe text-primary-foreground"
        >
          Explore collection
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm">
      <ul className="divide-y divide-black/5">
        {data.map((order) => (
          <li key={order.id}>
            <Link
              href={`/account/orders/${order.id}`}
              className="flex flex-col gap-3 p-4 transition-colors hover:bg-black/[0.02] sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{order.orderNumber}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}{" "}
                    · {order.items?.length ?? 0} item{(order.items?.length ?? 0) === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 pl-14 sm:pl-0">
                <OrderStatusBadge status={order.status} />
                <PaymentStatusBadge status={order.paymentStatus} />
                <span className="text-sm font-semibold">{formatPrice(order.total, order.currency)}</span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OrdersListFallback() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-20 w-full rounded-2xl" />
      ))}
      <div className="flex items-center justify-center gap-2 pt-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading orders…
      </div>
    </div>
  );
}
