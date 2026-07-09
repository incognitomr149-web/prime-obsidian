"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Heart, Loader2, Trash2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { ProductCard } from "@/components/storefront/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

type WishlistItem = {
  id: string;
  productId: string;
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    compareAtPrice?: number | null;
    rating: number;
    reviewCount: number;
    isLimited?: boolean;
    isFeatured?: boolean;
    category?: { name: string } | null;
    images?: { url: string; altText?: string | null }[];
  };
};

type ListResponse =
  | { success: true; data: { items: WishlistItem[] } | { wishlist: WishlistItem[] } | WishlistItem[] }
  | { success: false; error: string };

function extractItems(json: ListResponse): WishlistItem[] {
  if (!json.success) return [];
  const data = json.data;
  if (Array.isArray(data)) return data;
  if ("items" in data) return data.items;
  if ("wishlist" in data) return data.wishlist;
  return [];
}

export function WishlistView() {
  const qc = useQueryClient();

  const { data: items, isLoading, error } = useQuery({
    queryKey: ["account", "wishlist"],
    queryFn: async () => {
      const res = await fetch("/api/wishlist", { credentials: "include" });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const json = (await res.json()) as ListResponse;
      if (!json.success) throw new Error(json.error);
      return extractItems(json);
    },
    retry: 1,
  });

  const removeMutation = useMutation({
    mutationFn: async (productId: string) => {
      // Try DELETE with productId query param first (Subagent C's shape).
      const res = await fetch(`/api/wishlist?productId=${encodeURIComponent(productId)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error(`Failed (${res.status})`);
      }
      return productId;
    },
    onSuccess: () => {
      toast.success("Removed from wishlist");
      qc.invalidateQueries({ queryKey: ["account", "wishlist"] });
    },
    onError: () => toast.error("Could not remove item"),
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[3/4] w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-dashed border-black/10 bg-white/50 p-10 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-amber-500" />
        <p className="mt-3 text-sm font-medium">Wishlist is loading</p>
        <p className="mt-1 text-xs text-muted-foreground">
          The wishlist service is still warming up. Please check back in a moment.
        </p>
        <p className="mt-3 text-[11px] text-muted-foreground/70">
          {error instanceof Error ? error.message : "Unknown error"}
        </p>
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-black/10 bg-white/50 p-10 text-center">
        <Heart className="mx-auto h-8 w-8 text-muted-foreground/50" />
        <p className="mt-3 text-sm font-medium">Your wishlist is empty</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Tap the heart on any product to save it here.
        </p>
        <Link
          href="/products"
          className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-xs font-medium uppercase tracking-wide-luxe text-primary-foreground"
        >
          Explore collection
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
      {items.map((item) => {
        const p = item.product;
        const image = p.images?.[0]?.url;
        return (
          <div key={item.id} className="relative">
            <ProductCard
              product={{
                id: p.id,
                name: p.name,
                slug: p.slug,
                price: p.price,
                compareAtPrice: p.compareAtPrice ?? null,
                rating: p.rating,
                reviewCount: p.reviewCount,
                image,
                isLimited: p.isLimited,
                isFeatured: p.isFeatured,
                category: p.category,
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => removeMutation.mutate(p.id)}
              disabled={removeMutation.isPending && removeMutation.variables === p.id}
              className="absolute bottom-3 right-3 z-10 rounded-full bg-white/95 px-3 text-rose-700 shadow hover:bg-rose-50"
              aria-label="Remove from wishlist"
            >
              {removeMutation.isPending && removeMutation.variables === p.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <>
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </>
              )}
            </Button>
          </div>
        );
      })}
    </div>
  );
}
