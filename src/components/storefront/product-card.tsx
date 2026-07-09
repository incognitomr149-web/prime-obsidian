"use client";

import Link from "next/link";
import Image from "next/image";
import { Heart, Star, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/constants";

export type ProductCardData = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  rating: number;
  reviewCount: number;
  image?: string;
  isLimited?: boolean;
  isFeatured?: boolean;
  category?: { name: string } | null;
};

export function ProductCard({
  product,
  variant = "light",
  className,
}: {
  product: ProductCardData;
  variant?: "light" | "dark";
  className?: string;
}) {
  const dark = variant === "dark";
  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  return (
    <Link
      href={`/products/${product.slug}`}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl transition-all duration-500",
        dark
          ? "glass-dark-card hover:shadow-luxe-lg"
          : "border border-black/5 bg-white shadow-sm hover:shadow-luxe",
        className,
      )}
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-[var(--obs-plum)]/10 to-[var(--obs-blue)]/5">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-foreground/20">
            <ImageIcon />
          </div>
        )}

        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {product.isLimited && (
            <span className="rounded-full bg-[var(--obs-pink)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide-luxe text-white shadow">
              Limited
            </span>
          )}
          {discount > 0 && (
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide-luxe text-[var(--obs-deep)] shadow">
              −{discount}%
            </span>
          )}
        </div>

        {/* Wishlist */}
        <button
          type="button"
          aria-label="Add to wishlist"
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/80 text-[var(--obs-deep)] opacity-0 shadow backdrop-blur transition-all hover:bg-white group-hover:opacity-100"
          onClick={async (e) => {
            e.preventDefault();
            try {
              const res = await fetch("/api/wishlist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId: product.id }),
              });
              if (res.ok) toast.success("Saved to wishlist");
              else if (res.status === 401) toast.error("Sign in to save items");
              else toast.error("Could not save");
            } catch {
              toast.error("Could not save");
            }
          }}
        >
          <Heart className="h-4 w-4" />
        </button>

        {/* Hover arrow */}
        <div className="absolute bottom-3 right-3 grid h-9 w-9 translate-y-2 place-items-center rounded-full bg-white text-[var(--obs-deep)] opacity-0 shadow transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="h-4 w-4" />
        </div>
      </div>

      {/* Body */}
      <div className={cn("flex flex-1 flex-col p-4", dark ? "text-white" : "text-foreground")}>
        {product.category && (
          <span
            className={cn(
              "text-[10px] font-medium uppercase tracking-wide-luxe",
              dark ? "text-[var(--obs-gold)]" : "text-[var(--obs-purple)]",
            )}
          >
            {product.category.name}
          </span>
        )}
        <h3 className="mt-1 line-clamp-1 text-[15px] font-semibold tracking-tight">
          {product.name}
        </h3>
        <div className="mt-1 flex items-center gap-1.5">
          <Star className="h-3.5 w-3.5 fill-[var(--obs-gold)] text-[var(--obs-gold)]" />
          <span className={cn("text-xs", dark ? "text-white/60" : "text-muted-foreground")}>
            {product.rating.toFixed(1)} · {product.reviewCount} reviews
          </span>
        </div>
        <div className="mt-auto flex items-baseline gap-2 pt-3">
          <span className="text-base font-semibold">{formatPrice(product.price)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span
              className={cn(
                "text-xs line-through",
                dark ? "text-white/40" : "text-muted-foreground",
              )}
            >
              {formatPrice(product.compareAtPrice)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function ImageIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-5-5L5 21" />
    </svg>
  );
}
