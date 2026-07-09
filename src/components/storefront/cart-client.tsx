"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Tag, ShieldCheck, Truck, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/constants";
import { cn } from "@/lib/utils";

type CartItemImage = { url: string };
type CartItemProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  isActive: boolean;
  stock: number;
  images: CartItemImage[];
  variants?: { id: string; name: string; value: string; priceAdjustment: number }[];
};
type CartItem = {
  id: string;
  cartId: string;
  productId: string;
  variantId?: string | null;
  quantity: number;
  unitPrice: number;
  product: CartItemProduct;
};
type Cart = {
  id: string;
  userId: string;
  items: CartItem[];
  couponCode?: string | null;
};

export function CartClient() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
  } | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const revalidatedCoupon = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/account/login?next=/cart");
        return;
      }
      if (res.ok) {
        const json = await res.json();
        setCart(json.data);
        if (json.data?.couponCode && !revalidatedCoupon.current) {
          revalidatedCoupon.current = true;
          const sub = json.data.items.reduce(
            (s: number, i: CartItem) => s + i.unitPrice * i.quantity,
            0,
          );
          setCouponInput(json.data.couponCode);
          tryApply(json.data.couponCode, sub);
        }
      }
    } catch {
      toast.error("Could not load cart");
    } finally {
      setLoading(false);
    }
    // tryApply is a stable-enough closure for the load-once path; we deliberately
    // exclude it from deps so this effect only fires on mount.
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function tryApply(code: string, subtotal?: number) {
    setCouponBusy(true);
    try {
      const sub = subtotal ?? cartSubtotal;
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal: sub }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Coupon invalid");
        setAppliedCoupon(null);
        return;
      }
      setAppliedCoupon({ code: json.data.code, discount: json.data.discount });
      toast.success(`Coupon applied — ${formatPrice(json.data.discount)} off`);
    } catch {
      toast.error("Could not apply coupon");
    } finally {
      setCouponBusy(false);
    }
  }

  async function removeCoupon() {
    setAppliedCoupon(null);
    setCouponInput("");
    toast.info("Coupon removed");
  }

  async function updateQty(item: CartItem, newQty: number) {
    setUpdatingId(item.id);
    try {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, quantity: newQty }),
      });
      if (!res.ok) {
        const j = await res.json();
        toast.error(j.error ?? "Could not update");
        return;
      }
      const json = await res.json();
      if (json.data?.removed) {
        setCart((c) => (c ? { ...c, items: c.items.filter((i) => i.id !== item.id) } : c));
      } else {
        setCart((c) =>
          c
            ? { ...c, items: c.items.map((i) => (i.id === item.id ? { ...i, quantity: newQty } : i)) }
            : c,
        );
      }
      router.refresh();
    } catch {
      toast.error("Could not update");
    } finally {
      setUpdatingId(null);
    }
  }

  async function removeItem(item: CartItem) {
    try {
      const res = await fetch(`/api/cart?itemId=${item.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Could not remove");
        return;
      }
      setCart((c) => (c ? { ...c, items: c.items.filter((i) => i.id !== item.id) } : c));
      toast.success("Removed");
      router.refresh();
    } catch {
      toast.error("Could not remove");
    }
  }

  const items = cart?.items ?? [];
  const cartSubtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const discount = appliedCoupon?.discount ?? 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discount);
  const tax = Math.round(discountedSubtotal * 0.08 * 100) / 100;
  const shipping = discountedSubtotal >= 150 || discountedSubtotal === 0 ? 0 : 15;
  const total = Math.round((discountedSubtotal + tax + shipping) * 100) / 100;

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <Skeleton className="h-10 w-48" />
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-28 w-full rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!cart || items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-20 text-center sm:px-8 sm:py-28">
        <div className="glass-frost-light mx-auto grid h-20 w-20 place-items-center rounded-full shadow-luxe">
          <ShoppingBag className="h-9 w-9 text-[var(--obs-purple)]" />
        </div>
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
          Your cart
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Cart is empty</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
          Discover the OBSIDIAN collection — titanium, carbon and leather, considered to the last detail.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/products"
            className="group inline-flex items-center gap-2 rounded-full bg-foreground px-7 py-3 text-[13px] font-semibold uppercase tracking-wide-luxe text-background transition hover:opacity-90"
          >
            Explore the collection
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/products?filter=featured"
            className="inline-flex items-center gap-2 rounded-full border border-black/10 px-7 py-3 text-[13px] font-semibold uppercase tracking-wide-luxe text-foreground transition hover:bg-black/5"
          >
            Signature pieces
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
            Shopping bag
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Your selection
          </h1>
        </div>
        <Link
          href="/products"
          className="group inline-flex items-center gap-1.5 self-start text-[12px] font-semibold uppercase tracking-wide-luxe text-foreground/70 transition hover:text-foreground sm:self-auto"
        >
          Continue shopping
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Items */}
        <div className="space-y-4 lg:col-span-2">
          {items.map((item) => {
            const variant = item.variantId
              ? item.product.variants?.find((v) => v.id === item.variantId)
              : null;
            return (
              <div
                key={item.id}
                className="glass-frost-light flex gap-4 rounded-2xl p-4 shadow-sm sm:p-5"
              >
                <Link
                  href={`/products/${item.product.slug}`}
                  className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-xl border border-black/5 bg-white sm:w-28"
                >
                  <Image
                    src={item.product.images[0]?.url ?? "/products/headphones.png"}
                    alt={item.product.name}
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                </Link>

                <div className="flex flex-1 flex-col">
                  <div className="flex flex-1 items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/products/${item.product.slug}`}
                        className="line-clamp-1 text-sm font-semibold tracking-tight text-foreground hover:text-[var(--obs-purple)] sm:text-base"
                      >
                        {item.product.name}
                      </Link>
                      {variant && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {variant.name}: <span className="font-medium text-foreground/80">{variant.value}</span>
                        </p>
                      )}
                      <div className="mt-1 flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {formatPrice(item.unitPrice)}
                        </span>
                        {item.product.compareAtPrice && item.product.compareAtPrice > item.unitPrice && (
                          <span className="text-xs text-muted-foreground line-through">
                            {formatPrice(item.product.compareAtPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item)}
                      className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition hover:bg-black/5 hover:text-[var(--obs-pink)]"
                      aria-label="Remove"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-end justify-between">
                    {/* Qty stepper */}
                    <div className="inline-flex items-center rounded-full border border-black/10 bg-white">
                      <button
                        type="button"
                        onClick={() => updateQty(item, Math.max(0, item.quantity - 1))}
                        disabled={updatingId === item.id}
                        className="grid h-8 w-8 place-items-center rounded-full text-foreground/70 transition hover:text-foreground disabled:opacity-50"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-7 text-center text-sm font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item, Math.min(99, item.quantity + 1))}
                        disabled={updatingId === item.id}
                        className="grid h-8 w-8 place-items-center rounded-full text-foreground/70 transition hover:text-foreground disabled:opacity-50"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-foreground sm:text-base">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Trust badges */}
          <div className="grid grid-cols-3 gap-2 pt-2 text-center">
            <TrustBadge icon={<ShieldCheck className="h-4 w-4" />} label="Secure checkout" />
            <TrustBadge icon={<Truck className="h-4 w-4" />} label="Free ship over $150" />
            <TrustBadge icon={<Lock className="h-4 w-4" />} label="Encrypted" />
          </div>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="glass-frost-light rounded-2xl p-5 shadow-sm sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
              Order summary
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">Total</h2>

            {/* Coupon */}
            <div className="mt-5">
              <label className="text-[11px] font-medium uppercase tracking-wide-luxe text-muted-foreground">
                Promo code
              </label>
              {appliedCoupon ? (
                <div className="mt-2 flex items-center justify-between rounded-full border border-[var(--obs-purple)]/30 bg-[var(--obs-purple)]/5 px-4 py-2.5">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[var(--obs-purple)]">
                    <Tag className="h-3.5 w-3.5" />
                    {appliedCoupon.code}
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-xs text-muted-foreground underline-offset-4 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="mt-2 flex gap-2">
                  <Input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="WELCOME10"
                    className="h-11 rounded-full border-black/10 uppercase tracking-wide-luxe"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && couponInput.trim()) {
                        e.preventDefault();
                        tryApply(couponInput.trim());
                      }
                    }}
                  />
                  <Button
                    type="button"
                    onClick={() => couponInput.trim() && tryApply(couponInput.trim())}
                    disabled={couponBusy || !couponInput.trim()}
                    variant="outline"
                    className="h-11 rounded-full px-5"
                  >
                    Apply
                  </Button>
                </div>
              )}
              <p className="mt-2 text-[11px] text-muted-foreground">
                Try <span className="font-semibold text-foreground">WELCOME10</span> (10% off $100+) or{" "}
                <span className="font-semibold text-foreground">OBSIDIAN50</span> ($50 off $500+).
              </p>
            </div>

            <Separator className="my-5" />

            <dl className="space-y-2.5 text-sm">
              <Row label="Subtotal" value={formatPrice(cartSubtotal)} />
              {discount > 0 && (
                <Row
                  label={
                    <span className="text-[var(--obs-purple)]">
                      Discount ({appliedCoupon?.code})
                    </span>
                  }
                  value={<span className="text-[var(--obs-purple)]">−{formatPrice(discount)}</span>}
                />
              )}
              <Row label="Tax (8%)" value={formatPrice(tax)} />
              <Row
                label="Shipping"
                value={
                  shipping === 0 ? (
                    <Badge className="rounded-full bg-[var(--obs-purple)]/10 text-[var(--obs-purple)] hover:bg-[var(--obs-purple)]/10">
                      Free
                    </Badge>
                  ) : (
                    formatPrice(shipping)
                  )
                }
              />
            </dl>

            <Separator className="my-5" />

            <div className="flex items-baseline justify-between">
              <span className="text-sm uppercase tracking-wide-luxe text-muted-foreground">Total</span>
              <span className="text-2xl font-semibold tracking-tight">{formatPrice(total)}</span>
            </div>

            <Button
              className="mt-5 h-12 w-full rounded-full bg-foreground text-background hover:opacity-90"
              onClick={() => {
                // Stash coupon for checkout page to read
                if (appliedCoupon) {
                  try {
                    sessionStorage.setItem("obs:coupon", appliedCoupon.code);
                  } catch {
                    // ignore
                  }
                } else {
                  try {
                    sessionStorage.removeItem("obs:coupon");
                  } catch {
                    // ignore
                  }
                }
                router.push("/checkout");
              }}
            >
              Proceed to checkout
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <Lock className="h-3 w-3" />
              Encrypted, secure checkout · 30-day returns
            </p>
          </div>
        </aside>
      </div>
    </div>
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

function TrustBadge({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-xl border border-black/5 bg-white/60 px-2 py-3">
      <span className="text-[var(--obs-purple)]">{icon}</span>
      <span className="text-[10px] font-medium uppercase tracking-wide-luxe text-muted-foreground">
        {label}
      </span>
    </div>
  );
}
