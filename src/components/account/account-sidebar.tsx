"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Package, MapPin, Heart, User, LogOut, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/components/account/use-auth";

const LINKS = [
  { href: "/account", label: "Dashboard", icon: LayoutDashboard },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/profile", label: "Profile", icon: User },
];

export function AccountSidebar({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { refresh } = useAuth();

  async function handleLogout() {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) throw new Error();
      toast.success("Signed out");
      refresh();
      router.push("/account/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out");
    }
  }

  return (
    <nav className="flex flex-col gap-1">
      <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-luxe text-muted-foreground">
        Account
      </p>
      {LINKS.map((link) => {
        const active = pathname === link.href;
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary/10 text-primary"
                : "text-foreground/70 hover:bg-black/[0.04] hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4 opacity-80" />
            <span>{link.label}</span>
          </Link>
        );
      })}

      {isAdmin && (
        <>
          <p className="mt-4 px-3 pb-2 text-[10px] font-semibold uppercase tracking-luxe text-muted-foreground">
            Operations
          </p>
          <Link
            href="/admin"
            className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/70 transition-colors hover:bg-black/[0.04] hover:text-foreground"
          >
            <Shield className="h-4 w-4 opacity-80" />
            <span>Admin console</span>
          </Link>
        </>
      )}

      <button
        type="button"
        onClick={handleLogout}
        className="mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/70 transition-colors hover:bg-rose-50 hover:text-rose-700"
      >
        <LogOut className="h-4 w-4 opacity-80" />
        <span>Sign out</span>
      </button>
    </nav>
  );
}
