import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { AccountShell } from "@/components/account/account-shell";
import { OrdersList } from "@/components/account/orders-list";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders" };

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/account/login");

  return (
    <AccountShell isAdmin={user.role === "ADMIN"}>
      <header className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
          Account · Orders
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Your orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track allocations, shipments and download invoices.
        </p>
      </header>
      <OrdersList />
    </AccountShell>
  );
}
