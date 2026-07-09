import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { AccountShell } from "@/components/account/account-shell";
import { AddressesManager } from "@/components/account/addresses-manager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Addresses" };

export default async function AddressesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/account/login");

  return (
    <AccountShell isAdmin={user.role === "ADMIN"}>
      <header className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
          Account · Addresses
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Saved addresses</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage shipping and billing addresses for faster checkout.
        </p>
      </header>
      <AddressesManager />
    </AccountShell>
  );
}
