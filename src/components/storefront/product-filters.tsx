"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, X, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export type CategoryOption = { id: string; name: string; slug: string };

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
];

const PRICE_RANGES = [
  { value: "", label: "Any price", min: undefined, max: undefined },
  { value: "0-100", label: "Under $100", min: "0", max: "100" },
  { value: "100-300", label: "$100 – $300", min: "100", max: "300" },
  { value: "300-600", label: "$300 – $600", min: "300", max: "600" },
  { value: "600-", label: "$600+", min: "600", max: undefined },
];

export function ProductFilters({
  categories,
  current,
}: {
  categories: CategoryOption[];
  current: {
    category?: string;
    q?: string;
    sort?: string;
    filter?: string;
    min?: string;
    max?: string;
  };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [q, setQ] = React.useState(current.q ?? "");
  const [mobileOpen, setMobileOpen] = React.useState(false);

  // Sync local q when URL ?q changes (e.g. back/forward nav)
  React.useEffect(() => {
    setQ(searchParams.get("q") ?? "");
  }, [searchParams]);

  // Debounced search -> updates ?q= (only when q differs from URL)
  React.useEffect(() => {
    const urlQ = searchParams.get("q") ?? "";
    if (q.trim() === urlQ.trim()) return; // skip if already synced
    const t = setTimeout(() => {
      const sp = new URLSearchParams(searchParams.toString());
      if (q.trim()) sp.set("q", q.trim());
      else sp.delete("q");
      sp.delete("page");
      router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
    }, 300);
    return () => clearTimeout(t);
  }, [q, pathname, router, searchParams]);

  function update(key: string, value: string) {
    const sp = new URLSearchParams(searchParams.toString());
    if (value) sp.set(key, value);
    else sp.delete(key);
    sp.delete("page");
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  }

  function updatePriceRange(value: string) {
    const sp = new URLSearchParams(searchParams.toString());
    const range = PRICE_RANGES.find((r) => r.value === value);
    if (!range) return;
    if (range.min !== undefined) sp.set("min", range.min);
    else sp.delete("min");
    if (range.max !== undefined) sp.set("max", range.max);
    else sp.delete("max");
    sp.delete("page");
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  }

  const currentRangeValue =
    PRICE_RANGES.find(
      (r) =>
        (r.min ?? "") === (current.min ?? "") && (r.max ?? "") === (current.max ?? ""),
    )?.value || "";

  function clearAll() {
    setQ("");
    router.replace(pathname, { scroll: false });
  }

  const hasActiveFilters =
    !!current.category || !!current.q || !!current.filter || !!current.min || !!current.max;

  const FilterContent = (
    <div className="space-y-6">
      {/* Category chips */}
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide-luxe text-muted-foreground">
          Category
        </p>
        <div className="flex flex-wrap gap-2">
          <Chip
            label="All"
            active={!current.category}
            onClick={() => update("category", "")}
          />
          {categories.map((c) => (
            <Chip
              key={c.id}
              label={c.name}
              active={current.category === c.slug}
              onClick={() => update("category", c.slug)}
            />
          ))}
        </div>
      </div>

      {/* Filter toggle (featured / limited) */}
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide-luxe text-muted-foreground">
          Highlights
        </p>
        <div className="flex flex-wrap gap-2">
          <Chip
            label="Signature"
            active={current.filter === "featured"}
            onClick={() =>
              update("filter", current.filter === "featured" ? "" : "featured")
            }
          />
          <Chip
            label="Limited Editions"
            active={current.filter === "limited"}
            onClick={() =>
              update("filter", current.filter === "limited" ? "" : "limited")
            }
          />
        </div>
      </div>

      {/* Price range */}
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide-luxe text-muted-foreground">
          Price
        </p>
        <Select value={currentRangeValue} onValueChange={updatePriceRange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Any price" />
          </SelectTrigger>
          <SelectContent>
            {PRICE_RANGES.map((r) => (
              <SelectItem key={r.value || "any"} value={r.value || "any"}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearAll}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--obs-purple)] hover:underline"
        >
          <X className="h-3 w-3" /> Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Desktop sidebar filters */}
      <aside className="hidden lg:block">
        <div className="sticky top-28 space-y-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
              Filters
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Refine the collection
            </p>
          </div>
          {FilterContent}
        </div>
      </aside>

      {/* Mobile / tablet: topbar with search + sheet trigger */}
      <div className="space-y-3 lg:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search the collection…"
            className="h-11 w-full rounded-full border border-border bg-white pl-10 pr-4 text-sm outline-none transition focus:border-foreground/30"
            aria-label="Search products"
          />
        </div>

        <div className="flex items-center gap-2">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
                {hasActiveFilters && (
                  <span className="ml-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--obs-purple)] px-1 text-[10px] font-semibold text-white">
                    !
                  </span>
                )}
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[320px] overflow-y-auto p-6">
              <SheetHeader>
                <SheetTitle className="text-left text-sm tracking-luxe">
                  FILTERS
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6">{FilterContent}</div>
            </SheetContent>
          </Sheet>

          <Select
            value={current.sort || "newest"}
            onValueChange={(v) => update("sort", v)}
          >
            <SelectTrigger className="h-11 flex-1">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Desktop top toolbar (search + sort) */}
      <div className="hidden items-center gap-3 lg:flex">
        <div className="relative w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search the collection…"
            className="h-11 w-full rounded-full border border-border bg-white pl-10 pr-4 text-sm outline-none transition focus:border-foreground/30"
            aria-label="Search products"
          />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Sort by</span>
          <Select
            value={current.sort || "newest"}
            onValueChange={(v) => update("sort", v)}
          >
            <SelectTrigger className="h-11 w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

function Chip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all",
        active
          ? "border-primary bg-primary text-primary-foreground shadow-sm"
          : "border-border bg-white text-foreground hover:border-foreground/30",
      )}
      aria-pressed={active}
    >
      {label}
    </button>
  );
}
