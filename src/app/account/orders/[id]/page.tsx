import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { OrderTimeline } from "@/components/storefront/order-timeline";
import { OrderPaidToast } from "@/components/storefront/order-paid-toast";
import { DemoConfirmButton } from "@/components/storefront/demo-confirm-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatPrice } from "@/lib/constants";
import {
  ArrowLeft,
  CheckCircle2,
  Truck,
  Package,
  Clock,
  ShieldCheck,
  MapPin,
  CreditCard,
} from "lucide-react";

export const metadata = { title: "Order detail" };

type Params = { params: Promise<{ id: string }> };

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

const PAYMENT_LABELS: Record<string, string> = {
  UNPAID: "Unpaid",
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

function statusVariant(status: string) {
  if (status === "PAID" || status === "DELIVERED") return "bg-[var(--obs-purple)]/10 text-[var(--obs-purple)] hover:bg-[var(--obs-purple)]/10";
  if (status === "FAILED" || status === "CANCELLED" || status === "REFUNDED")
    return "bg-[var(--obs-pink)]/10 text-[var(--obs-pink)] hover:bg-[var(--obs-pink)]/10";
  return "bg-foreground/10 text-foreground hover:bg-foreground/10";
}

export default async function OrderDetailPage({ params }: Params) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/account/login?next=/account/orders/${id}`);

  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: true,
      transactions: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) notFound();
  if (order.userId !== user.id && user.role !== "ADMIN") notFound();

  let shipping: {
    fullName: string;
    phone: string;
    line1: string;
    line2?: string | null;
    city: string;
    state?: string | null;
    postalCode: string;
    country: string;
  } | null = null;
  try {
    shipping = JSON.parse(order.shippingAddress);
  } catch {
    // ignore
  }

  return (
    <StorefrontShell>
      <OrderPaidToast />
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        <Link
          href="/account/orders"
          className="group inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide-luxe text-foreground/70 transition hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          All orders
        </Link>

        <header className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
              Order detail
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              {order.orderNumber}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Placed on{" "}
              {new Date(order.createdAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={`rounded-full ${statusVariant(order.status)}`}>
              {STATUS_LABELS[order.status] ?? order.status}
            </Badge>
            <Badge className={`rounded-full ${statusVariant(order.paymentStatus)}`}>
              {PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}
            </Badge>
          </div>
        </header>

        {/* Status timeline */}
        <section className="glass-frost-light mt-8 rounded-2xl p-5 shadow-sm sm:p-6">
          <OrderTimeline status={order.status} />
        </section>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {/* Items */}
          <div className="lg:col-span-2 space-y-6">
            <section className="glass-frost-light rounded-2xl p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-[var(--obs-purple)]" />
                <h2 className="text-sm font-semibold uppercase tracking-wide-luxe">
                  Items ({order.items.length})
                </h2>
              </div>
              <ul className="mt-5 space-y-4">
                {order.items.map((item) => (
                  <li key={item.id} className="flex gap-4">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-black/5 bg-white">
                      {item.productImage ? (
                        <Image
                          src={item.productImage}
                          alt={item.productName}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="grid h-full place-items-center text-foreground/20">
                          <Package className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col">
                      <p className="text-sm font-semibold tracking-tight text-foreground">
                        {item.productName}
                      </p>
                      {item.variantName && (
                        <p className="mt-0.5 text-xs text-muted-foreground">{item.variantName}</p>
                      )}
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Qty {item.quantity} · {formatPrice(item.unitPrice)}
                      </p>
                      <span className="mt-auto text-sm font-semibold tabular-nums text-foreground">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Shipping address */}
            {shipping && (
              <section className="glass-frost-light rounded-2xl p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[var(--obs-purple)]" />
                  <h2 className="text-sm font-semibold uppercase tracking-wide-luxe">
                    Shipping address
                  </h2>
                </div>
                <div className="mt-4 text-sm">
                  <p className="font-semibold text-foreground">{shipping.fullName}</p>
                  <p className="mt-0.5 text-muted-foreground">{shipping.phone}</p>
                  <p className="mt-1 text-muted-foreground">
                    {shipping.line1}
                    {shipping.line2 ? `, ${shipping.line2}` : ""}
                    <br />
                    {shipping.city}
                    {shipping.state ? `, ${shipping.state}` : ""} {shipping.postalCode}
                    <br />
                    {shipping.country}
                  </p>
                </div>
              </section>
            )}

            {/* Payment / transactions */}
            <section className="glass-frost-light rounded-2xl p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-[var(--obs-purple)]" />
                <h2 className="text-sm font-semibold uppercase tracking-wide-luxe">Payment</h2>
              </div>
              <div className="mt-4 space-y-2 text-sm">
                <Row label="Method" value={order.paymentMethod ?? "—"} />
                <Row label="Status" value={PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus} />
                {order.transactions[0]?.providerTxnId && (
                  <Row
                    label="Transaction ID"
                    value={<span className="font-mono text-xs">{order.transactions[0].providerTxnId}</span>}
                  />
                )}
                {order.transactions[0]?.provider && (
                  <Row label="Provider" value={order.transactions[0].provider} />
                )}
              </div>
            </section>
          </div>

          {/* Summary */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="glass-frost-light rounded-2xl p-5 shadow-sm sm:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
                Summary
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight">Totals</h2>

              <dl className="mt-5 space-y-2.5 text-sm">
                <Row label="Subtotal" value={formatPrice(order.subtotal)} />
                {order.discount > 0 && (
                  <Row
                    label={<span className="text-[var(--obs-purple)]">Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span>}
                    value={<span className="text-[var(--obs-purple)]">−{formatPrice(order.discount)}</span>}
                  />
                )}
                <Row label="Tax" value={formatPrice(order.tax)} />
                <Row
                  label="Shipping"
                  value={order.shipping === 0 ? <span className="text-[var(--obs-purple)]">Free</span> : formatPrice(order.shipping)}
                />
              </dl>

              <Separator className="my-5" />

              <div className="flex items-baseline justify-between">
                <span className="text-sm uppercase tracking-wide-luxe text-muted-foreground">Total</span>
                <span className="text-2xl font-semibold tracking-tight">{formatPrice(order.total)}</span>
              </div>

              {order.status === "PENDING" && order.paymentStatus !== "PAID" && (
                <div className="mt-5 rounded-xl border border-dashed border-black/10 bg-white/40 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide-luxe text-foreground">
                    Demo payment
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Payment providers are in placeholder mode. You can confirm this order as paid for demonstration.
                  </p>
                  <DemoConfirmButton orderId={order.id} />
                </div>
              )}

              <div className="mt-5 space-y-1.5 text-[11px] text-muted-foreground">
                <p className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3 w-3 text-[var(--obs-purple)]" /> 3-year atelier warranty
                </p>
                <p className="flex items-center gap-1.5">
                  <Truck className="h-3 w-3 text-[var(--obs-purple)]" /> Insured, tracked shipping
                </p>
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3 w-3 text-[var(--obs-purple)]" /> 30-day returns
                </p>
              </div>

              <Button
                asChild
                variant="outline"
                className="mt-5 h-11 w-full rounded-full"
              >
                <Link href="/products">Continue shopping</Link>
              </Button>
            </div>
          </aside>
        </div>
      </div>
    </StorefrontShell>
  );
}

function Row({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums text-foreground">{value}</dd>
    </div>
  );
}
