"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, Heart, Check, Loader2, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/constants";

export type Variant = {
  id: string;
  name: string;
  value: string;
  priceAdjustment: number;
  stock: number;
};

export function AddToCart({
  productId,
  productName,
  basePrice,
  variants,
  stock,
  compareAtPrice,
}: {
  productId: string;
  productName: string;
  basePrice: number;
  variants: Variant[];
  stock: number;
  compareAtPrice?: number | null;
}) {
  const router = useRouter();
  const [selectedVariant, setSelectedVariant] = React.useState<Variant | null>(
    variants[0] ?? null,
  );
  const [qty, setQty] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [wishlistLoading, setWishlistLoading] = React.useState(false);
  const [added, setAdded] = React.useState(false);

  const effectivePrice = basePrice + (selectedVariant?.priceAdjustment || 0);
  const effectiveStock = selectedVariant ? selectedVariant.stock : stock;
  const outOfStock = effectiveStock <= 0;

  // Group variants by name (e.g. "Finish", "Strap", "Device")
  const variantGroups = React.useMemo(() => {
    const map = new Map<string, Variant[]>();
    for (const v of variants) {
      const list = map.get(v.name) ?? [];
      list.push(v);
      map.set(v.name, list);
    }
    return Array.from(map.entries());
  }, [variants]);

  // Update selected variant when group selections change.
  // We keep a single "active" variant per group; for simplicity, if there's only
  // one group, this is just the selection. If multiple groups, we join the first
  // value of each subsequent group (admin can configure combined variants later).
  const [groupSelections, setGroupSelections] = React.useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const [name, list] of variantGroups) init[name] = list[0]?.value ?? "";
    return init;
  });

  // Match selected variant against the full variants list (handles single-group case)
  React.useEffect(() => {
    if (variants.length === 0) {
      setSelectedVariant(null);
      return;
    }
    // If there's a single variant group, pick the matching variant.
    if (variantGroups.length === 1) {
      const [groupName, list] = variantGroups[0];
      const val = groupSelections[groupName];
      const match = list.find((v) => v.value === val) ?? null;
      setSelectedVariant(match);
    } else {
      // Multi-group: pick the first variant that matches the first group selection.
      const [firstName, firstList] = variantGroups[0];
      const val = groupSelections[firstName];
      const match = firstList.find((v) => v.value === val) ?? null;
      setSelectedVariant(match);
    }
    // Reset qty if it exceeds new stock
    setQty(1);
  }, [groupSelections, variants, variantGroups]);

  async function handleAdd() {
    if (outOfStock) return;
    setLoading(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          variantId: selectedVariant?.id,
          quantity: qty,
        }),
      });
      if (res.status === 401) {
        toast.error("Please sign in to add items to your cart.");
        router.push("/account/login?next=/products/" + encodeURIComponent(productName));
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        toast.error(data?.error || "Could not add to cart");
        return;
      }
      toast.success(`${productName} added to bag`);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
      router.refresh();
    } catch {
      toast.error("Network error — please try again");
    } finally {
      setLoading(false);
    }
  }

  async function handleWishlist() {
    setWishlistLoading(true);
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (res.status === 401) {
        toast.error("Sign in to save items to your wishlist");
        return;
      }
      if (!res.ok) {
        toast.error("Could not save to wishlist");
        return;
      }
      toast.success("Saved to wishlist");
    } catch {
      toast.error("Network error — please try again");
    } finally {
      setWishlistLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Variant selectors */}
      {variantGroups.map(([groupName, list]) => (
        <div key={groupName}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide-luxe text-muted-foreground">
              {groupName}
            </span>
            <span className="text-xs text-foreground/60">
              {groupSelections[groupName]}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {list.map((v) => {
              const active = groupSelections[groupName] === v.value;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() =>
                    setGroupSelections((p) => ({ ...p, [groupName]: v.value }))
                  }
                  className={cn(
                    "min-h-[44px] rounded-full border px-4 py-2 text-sm transition-all",
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border bg-white text-foreground hover:border-foreground/40",
                  )}
                  aria-pressed={active}
                >
                  {v.value}
                  {v.priceAdjustment > 0 && (
                    <span className={cn("ml-1.5 text-xs", active ? "text-primary-foreground/80" : "text-muted-foreground")}>
                      +{formatPrice(v.priceAdjustment)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Price + stock status */}
      <div className="flex items-end justify-between border-y border-black/5 py-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide-luxe text-muted-foreground">
            Price
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight">
              {formatPrice(effectivePrice)}
            </span>
            {compareAtPrice && compareAtPrice > effectivePrice && (
              <span className="text-sm text-muted-foreground line-through">
                {formatPrice(compareAtPrice)}
              </span>
            )}
          </div>
        </div>
        <div className="text-right">
          {outOfStock ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--obs-pink)]/10 px-3 py-1 text-xs font-medium text-[var(--obs-pink)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--obs-pink)]" />
              Out of stock
            </span>
          ) : effectiveStock <= 5 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--obs-gold)]/15 px-3 py-1 text-xs font-medium text-[var(--obs-gold)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--obs-gold)]" />
              Only {effectiveStock} left
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              In stock
            </span>
          )}
        </div>
      </div>

      {/* Quantity + Add to bag */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
        <div className="flex h-12 items-center justify-between rounded-full border border-border bg-white px-1.5 sm:w-36">
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1 || loading}
            className="grid h-9 w-9 place-items-center rounded-full text-foreground transition hover:bg-black/5 disabled:opacity-40"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-8 text-center text-sm font-semibold tabular-nums">{qty}</span>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => setQty((q) => Math.min(99, q + 1))}
            disabled={qty >= 99 || loading || qty >= effectiveStock}
            className="grid h-9 w-9 place-items-center rounded-full text-foreground transition hover:bg-black/5 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={loading || outOfStock}
          className={cn(
            "group relative flex h-12 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full px-8 text-[13px] font-semibold uppercase tracking-wide-luxe text-white shadow-luxe transition-all",
            outOfStock
              ? "cursor-not-allowed bg-muted text-muted-foreground shadow-none"
              : "bg-gradient-to-r from-[var(--obs-blue)] via-[var(--obs-purple)] to-[var(--obs-pink)] hover:shadow-luxe-lg",
          )}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Adding…
            </>
          ) : added ? (
            <>
              <Check className="h-4 w-4" /> Added to bag
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" /> Add to bag
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleWishlist}
          disabled={wishlistLoading}
          aria-label="Add to wishlist"
          className="grid h-12 w-12 place-items-center rounded-full border border-border bg-white text-foreground transition hover:border-foreground/40 hover:bg-black/5 disabled:opacity-50"
        >
          {wishlistLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Heart className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}
