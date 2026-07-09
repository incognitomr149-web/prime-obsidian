import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { AccountShell } from "@/components/account/account-shell";
import { WishlistView } from "@/components/account/wishlist-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Wishlist" };

export default async function WishlistPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/account/login");

  return (
    <AccountShell isAdmin={user.role === "ADMIN"}>
      <header className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
          Account · Wishlist
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Your wishlist</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Curated pieces you&apos;ve set aside. Move them to cart any time.
        </p>
      </header>
      <WishlistView />
    </AccountShell>
  );
}
