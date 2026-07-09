import type { Metadata } from "next";
import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { ProductCard } from "@/components/storefront/product-card";
import { ProductFilters } from "@/components/storefront/product-filters";
import { PackageSearch, ArrowRight } from "lucide-react";
import Link from "next/link";

export const revalidate = 60;

type SearchParams = {
  category?: string;
  filter?: string;
  q?: string;
  sort?: string;
  min?: string;
  max?: string;
  page?: string;
  limit?: string;
};

export const metadata: Metadata = {
  title: "The Collection — Luxury Technology Accessories",
  description:
    "Explore the full OBSIDIAN collection of reference-grade technology accessories — headphones, wearables, workspace instruments, power, mobile and travel.",
  alternates: { canonical: "/products" },
  openGraph: {
    title: "The Collection — OBSIDIAN",
    description:
      "Reference-grade technology accessories, crafted in titanium, carbon and leather.",
    type: "website",
  },
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const category = sp.category?.trim() || undefined;
  const filter = sp.filter?.trim() as "featured" | "limited" | undefined;
  const q = sp.q?.trim() || undefined;
  const sort = sp.sort?.trim() || "newest";
  const min = sp.min ? Number(sp.min) : undefined;
  const max = sp.max ? Number(sp.max) : undefined;
  const page = Math.max(1, Number(sp.page || "1"));
  const limit = 24;

  // Build the where clause
  const where = {
    isActive: true,
    ...(category ? { category: { slug: category } } : {}),
    ...(filter === "featured" ? { isFeatured: true } : {}),
    ...(filter === "limited" ? { isLimited: true } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q } },
            { description: { contains: q } },
            { sku: { contains: q } },
          ],
        }
      : {}),
    ...(typeof min === "number" && !Number.isNaN(min) ? { price: { gte: min } } : {}),
    ...((typeof min === "number" && !Number.isNaN(min) && typeof max === "number" && !Number.isNaN(max))
      ? { price: { gte: min, lte: max } }
      : typeof max === "number" && !Number.isNaN(max)
        ? { price: { lte: max } }
        : {}),
  } as const;

  const orderBy =
    sort === "price-asc"
      ? ({ price: "asc" } as const)
      : sort === "price-desc"
        ? ({ price: "desc" } as const)
        : sort === "rating"
          ? ({ rating: "desc" } as const)
          : ({ createdAt: "desc" } as const);

  const [products, total, categories, activeCategory] = await Promise.all([
    db.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        images: { take: 1, orderBy: { position: "asc" } },
        category: { select: { name: true, slug: true } },
      },
    }),
    db.product.count({ where }),
    db.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    category
      ? db.category.findUnique({ where: { slug: category }, select: { name: true, description: true } })
      : Promise.resolve(null),
  ]);

  const cards = products.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    rating: p.rating,
    reviewCount: p.reviewCount,
    image: p.images[0]?.url ?? null,
    isLimited: p.isLimited,
    isFeatured: p.isFeatured,
    category: p.category,
  }));

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const eyebrow = filter === "featured" ? "Signature" : filter === "limited" ? "Limited Editions" : "The Collection";
  const heading = activeCategory?.name ?? (filter === "featured" ? "Signature pieces" : filter === "limited" ? "Limited & numbered" : "The Collection");

  return (
    <StorefrontShell>
      {/* Hero strip */}
      <section className="obs-hero-gradient relative overflow-hidden pt-32 pb-20 text-white sm:pt-36 sm:pb-24">
        <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-gold)]">
            {eyebrow}
          </p>
          <h1 className="mt-3 text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            <span className="gradient-text-aurora">{heading}</span>
          </h1>
          <p className="mt-3 max-w-xl text-pretty text-sm text-white/65">
            {activeCategory?.description ||
              "Reference-grade technology accessories. Considered to the last detail."}
          </p>
        </div>
      </section>

      {/* Main listing */}
      <section className="bg-background py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="lg:grid lg:grid-cols-[240px_1fr] lg:gap-10">
            <ProductFilters
              categories={categories}
              current={{
                category,
                q,
                sort,
                filter,
                min: sp.min,
                max: sp.max,
              }}
            />

            <div className="mt-8 lg:mt-0">
              {/* Result count + sort bar (visible on desktop top of grid; on mobile the filter has sort) */}
              <div className="mb-5 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">{total}</span>{" "}
                  {total === 1 ? "piece" : "pieces"}
                  {q && (
                    <>
                      {" "}for <span className="text-foreground">“{q}”</span>
                    </>
                  )}
                </p>
              </div>

              {cards.length === 0 ? (
                <EmptyState />
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-3">
                  {cards.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-2">
                  <PageLink
                    page={page - 1}
                    disabled={page <= 1}
                    searchParams={sp}
                    label="Previous"
                  />
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => Math.abs(p - page) <= 2 || p === 1 || p === totalPages)
                    .map((p, i, arr) => (
                      <span key={p} className="flex items-center">
                        {i > 0 && arr[i - 1] !== p - 1 && (
                          <span className="px-2 text-muted-foreground">…</span>
                        )}
                        <PageLink
                          page={p}
                          active={p === page}
                          searchParams={sp}
                          label={String(p)}
                        />
                      </span>
                    ))}
                  <PageLink
                    page={page + 1}
                    disabled={page >= totalPages}
                    searchParams={sp}
                    label="Next"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Concierge CTA */}
      <section className="border-t border-black/5 bg-white py-16">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 sm:px-8 md:flex-row md:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
              Concierge
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Looking for something specific?
            </h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              Our atelier concierge will source, gift-wrap, and deliver — by hand if
              you prefer.
            </p>
          </div>
          <Link
            href="/contact"
            className="group inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-[12px] font-semibold uppercase tracking-wide-luxe text-background transition hover:opacity-90"
          >
            Speak to concierge
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>
    </StorefrontShell>
  );
}

function EmptyState() {
  return (
    <div className="rounded-3xl border border-dashed border-border bg-muted/20 p-12 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white shadow-sm">
        <PackageSearch className="h-6 w-6 text-muted-foreground" />
      </div>
      <p className="mt-4 text-sm font-semibold text-foreground">No pieces match these filters.</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Try widening your price range or clearing the search.
      </p>
      <Link
        href="/products"
        className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wide-luxe text-foreground transition hover:border-foreground/30"
      >
        View full collection
      </Link>
    </div>
  );
}

function PageLink({
  page,
  active,
  disabled,
  searchParams,
  label,
}: {
  page: number;
  active?: boolean;
  disabled?: boolean;
  searchParams: SearchParams;
  label: string;
}) {
  if (disabled) {
    return (
      <span className="grid h-10 min-w-10 place-items-center rounded-full border border-border bg-white px-3 text-xs font-medium text-muted-foreground/50">
        {label}
      </span>
    );
  }
  const sp = new URLSearchParams();
  if (searchParams.category) sp.set("category", searchParams.category);
  if (searchParams.filter) sp.set("filter", searchParams.filter);
  if (searchParams.q) sp.set("q", searchParams.q);
  if (searchParams.sort) sp.set("sort", searchParams.sort);
  if (searchParams.min) sp.set("min", searchParams.min);
  if (searchParams.max) sp.set("max", searchParams.max);
  if (page > 1) sp.set("page", String(page));
  const href = `/products?${sp.toString()}`;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`grid h-10 min-w-10 place-items-center rounded-full border px-3 text-xs font-semibold transition ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-white text-foreground hover:border-foreground/30"
      }`}
    >
      {label}
    </Link>
  );
}

// silence unused warning for formatPrice import when filter logic changes
