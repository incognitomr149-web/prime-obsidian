"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Ticket,
  FolderTree,
  Star,
  LogOut,
  Bell,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen bg-[#0b0717] text-white">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-[var(--obs-night)] lg:flex">
        <div className="flex items-center gap-2.5 px-6 py-6">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-white/10 ring-1 ring-white/20">
            <span className="block h-3 w-3 rotate-45 bg-gradient-to-br from-white via-[#d8b6ff] to-[#ffb3c0]" />
          </span>
          <div>
            <p className="text-sm font-semibold tracking-luxe">OBSIDIAN</p>
            <p className="text-[10px] uppercase tracking-wide-luxe text-white/40">Atelier Console</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-2">
          {NAV.map((item) => {
            const active =
              item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-white/10 text-white ring-1 ring-white/15"
                    : "text-white/55 hover:bg-white/5 hover:text-white",
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          <Link href="/api/auth/logout">
            <Button
              variant="ghost"
              className="w-full justify-start text-white/55 hover:bg-white/5 hover:text-white"
            >
              <LogOut className="mr-2 h-4 w-4" /> Sign out
            </Button>
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[var(--obs-night)]/80 px-5 py-3 backdrop-blur-xl lg:px-8">
          <div>
            <p className="text-[10px] uppercase tracking-wide-luxe text-white/40">Atelier Console</p>
            <h1 className="text-sm font-semibold capitalize">
              {pathname.split("/").filter(Boolean)[1] ?? "Dashboard"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button className="relative grid h-9 w-9 place-items-center rounded-full text-white/60 hover:bg-white/10">
              <Bell className="h-4 w-4" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[var(--obs-pink)]" />
            </button>
            <div className="hidden h-9 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 sm:flex">
              <div className="h-6 w-6 rounded-full bg-gradient-to-br from-[var(--obs-blue)] to-[var(--obs-purple)]" />
              <span className="text-xs text-white/70">Administrator</span>
            </div>
          </div>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b border-white/10 px-3 py-2 lg:hidden">
          {NAV.map((item) => {
            const active =
              item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs",
                  active ? "bg-white/10 text-white" : "text-white/50",
                )}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <main className="flex-1 p-5 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
