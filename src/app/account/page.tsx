import { redirect } from "next/navigation";
import Link from "next/link";
import { Package, MapPin, Heart, User, ArrowRight, Sparkles, Shield } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { AccountShell } from "@/components/account/account-shell";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/account/order-status-badge";
import { formatPrice } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata = { title: "Account" };

export default async function AccountDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/account/login");

  const [recentOrders, wishlistCount, addressCount] = await Promise.all([
    db.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 4,
      include: { items: { take: 1 } },
    }),
    db.wishlistItem.count({ where: { userId: user.id } }),
    db.address.count({ where: { userId: user.id } }),
  ]);

  const totalSpent = await db.order.aggregate({
    where: { userId: user.id, paymentStatus: "PAID" },
    _sum: { total: true },
  });

  const isAdmin = user.role === "ADMIN";

  return (
    <AccountShell isAdmin={isAdmin}>
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-3xl border border-black/5 bg-[var(--obs-deep)] p-7 text-white sm:p-9">
        <div className="obs-hero-gradient absolute inset-0" />
        <div className="bg-noise absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[var(--obs-purple)]/40 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-gold)]">
              {isAdmin ? "Atelier administrator" : "Atelier member"}
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Welcome back, {user.name?.split(" ")[0] ?? "Member"}.
            </h1>
            <p className="mt-2 max-w-md text-sm text-white/70">
              {user.emailVerified
                ? "Your membership is active. Manage your collection, orders and saved pieces below."
                : "Your account is awaiting email verification — some features may be limited."}
            </p>
          </div>
          <div className="glass-frost rounded-2xl px-5 py-4 text-right">
            <p className="text-[10px] font-medium uppercase tracking-wide-luxe text-white/60">
              Lifetime spend
            </p>
            <p className="mt-1 text-2xl font-semibold">{formatPrice(totalSpent._sum.total ?? 0)}</p>
            <p className="text-[11px] text-white/60">{recentOrders.length} recent orders</p>
          </div>
        </div>
      </section>

      {!user.emailVerified && (
        <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-amber-800">
              <Sparkles className="mr-1.5 inline h-4 w-4" />
              Verify your email to unlock priority allocations and the full concierge experience.
            </p>
            <Link
              href="/account/profile"
              className="text-xs font-medium uppercase tracking-wide-luxe text-amber-900 underline-offset-4 hover:underline"
            >
              Resend verification
            </Link>
          </div>
        </section>
      )}

      {/* Quick links */}
      <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <QuickLink href="/account/orders" icon={Package} label="Orders" value={`${recentOrders.length} placed`} />
        <QuickLink href="/account/addresses" icon={MapPin} label="Addresses" value={`${addressCount} saved`} />
        <QuickLink href="/account/wishlist" icon={Heart} label="Wishlist" value={`${wishlistCount} items`} />
        <QuickLink href="/account/profile" icon={User} label="Profile" value="Account settings" />
      </section>

      {/* Recent orders */}
      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">Recent orders</h2>
          <Link
            href="/account/orders"
            className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wide-luxe text-muted-foreground hover:text-foreground"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/10 bg-white/50 p-10 text-center">
            <Package className="mx-auto h-8 w-8 text-muted-foreground/50" />
            <p className="mt-3 text-sm font-medium">No orders yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Your allocations and purchases will appear here.
            </p>
            <Link
              href="/products"
              className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-xs font-medium uppercase tracking-wide-luxe text-primary-foreground"
            >
              Explore collection
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm">
            <ul className="divide-y divide-black/5">
              {recentOrders.map((order) => (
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
                          · {order.items.length} item{order.items.length === 1 ? "" : "s"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 pl-14 sm:pl-0">
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                      <span className="text-sm font-semibold">{formatPrice(order.total)}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {isAdmin && (
        <section className="mt-8 rounded-2xl border border-black/5 bg-gradient-to-br from-[var(--obs-plum)]/5 to-[var(--obs-purple)]/5 p-6">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--obs-purple)] text-white">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Administrator access</p>
              <p className="text-xs text-muted-foreground">
                You have admin privileges. Open the operations console to manage products, orders, and users.
              </p>
            </div>
          </div>
          <Link
            href="/admin"
            className="mt-4 inline-flex h-10 items-center rounded-full bg-[var(--obs-deep)] px-5 text-xs font-medium uppercase tracking-wide-luxe text-white"
          >
            Open admin console <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </section>
      )}
    </AccountShell>
  );
}

function QuickLink({
  href,
  icon: Icon,
  label,
  value,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-black/5 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-luxe"
    >
      <div className="flex items-start justify-between">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground/40 transition-all group-hover:translate-x-0.5 group-hover:text-foreground" />
      </div>
      <p className="mt-4 text-[10px] font-semibold uppercase tracking-wide-luxe text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold tracking-tight">{value}</p>
    </Link>
  );
}
