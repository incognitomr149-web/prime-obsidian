"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Search, Heart, ShoppingBag, User, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";

const NAV = [
  { href: "/products", label: "Collection" },
  { href: "/products?filter=featured", label: "Signature" },
  { href: "/products?filter=limited", label: "Limited" },
  { href: "/about", label: "Atelier" },
  { href: "/contact", label: "Concierge" },
];

export function SiteHeader({ cartCount = 0 }: { cartCount?: number }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const onHome = pathname === "/";
  const solid = scrolled || !onHome;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-500",
        solid ? "glass-frost-light border-b border-black/5 py-3" : "bg-transparent py-5",
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="OBSIDIAN home">
          <span
            className={cn(
              "grid h-8 w-8 place-items-center rounded-md transition-colors",
              solid ? "bg-primary" : "bg-white/10 ring-1 ring-white/25",
            )}
          >
            <span className="block h-3 w-3 rotate-45 bg-gradient-to-br from-white via-[#d8b6ff] to-[#ffb3c0]" />
          </span>
          <span
            className={cn(
              "text-[15px] font-semibold tracking-luxe transition-colors",
              solid ? "text-foreground" : "text-white",
            )}
          >
            OBSIDIAN
          </span>
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative text-[12px] font-medium tracking-wide-luxe uppercase transition-colors",
                "after:absolute after:-bottom-1.5 after:left-0 after:h-px after:w-0 after:bg-current after:transition-all hover:after:w-full",
                solid ? "text-foreground/80 hover:text-foreground" : "text-white/80 hover:text-white",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <ActionLink href="/products" solid={solid} label="Search">
            <Search className="h-[18px] w-[18px]" />
          </ActionLink>
          <ActionLink href="/account" solid={solid} label="Account">
            <User className="h-[18px] w-[18px]" />
          </ActionLink>
          <ActionLink href="/account/wishlist" solid={solid} label="Wishlist">
            <Heart className="h-[18px] w-[18px]" />
          </ActionLink>
          <Link
            href="/cart"
            className={cn(
              "relative grid h-9 w-9 place-items-center rounded-full transition-colors",
              solid ? "text-foreground hover:bg-black/5" : "text-white hover:bg-white/10",
            )}
            aria-label="Cart"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--obs-pink)] px-1 text-[10px] font-semibold text-white">
                {cartCount}
              </span>
            )}
          </Link>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                className={cn(
                  "grid h-9 w-9 place-items-center rounded-full transition-colors lg:hidden",
                  solid ? "text-foreground hover:bg-black/5" : "text-white hover:bg-white/10",
                )}
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] border-l border-black/5 bg-white p-0">
              <SheetHeader className="px-6 pt-6">
                <SheetTitle className="text-left text-sm tracking-luxe">OBSIDIAN</SheetTitle>
              </SheetHeader>
              <nav className="mt-6 flex flex-col px-2">
                {NAV.map((item) => (
                  <SheetClose asChild key={item.href}>
                    <Link
                      href={item.href}
                      className="rounded-xl px-4 py-3.5 text-sm font-medium uppercase tracking-wide-luxe text-foreground/80 transition-colors hover:bg-black/5 hover:text-foreground"
                    >
                      {item.label}
                    </Link>
                  </SheetClose>
                ))}
              </nav>
              <div className="mt-6 flex flex-col gap-2 px-6">
                <SheetClose asChild>
                  <Link href="/account">
                    <Button variant="outline" className="w-full justify-start rounded-full">
                      <User className="mr-2 h-4 w-4" /> Sign in
                    </Button>
                  </Link>
                </SheetClose>
                <SheetClose asChild>
                  <Link href="/products">
                    <Button className="w-full rounded-full bg-primary">Explore Collection</Button>
                  </Link>
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

function ActionLink({
  children,
  href,
  solid,
  label,
}: {
  children: React.ReactNode;
  href: string;
  solid: boolean;
  label: string;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={cn(
        "hidden h-9 w-9 place-items-center rounded-full transition-colors sm:grid",
        solid ? "text-foreground hover:bg-black/5" : "text-white hover:bg-white/10",
      )}
    >
      {children}
    </Link>
  );
}
