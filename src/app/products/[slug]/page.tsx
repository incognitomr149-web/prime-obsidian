import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { ProductCard } from "@/components/storefront/product-card";
import { ProductGallery } from "@/components/storefront/product-gallery";
import { AddToCart } from "@/components/storefront/add-to-cart";
import { ReviewForm } from "@/components/storefront/review-form";
import { getCurrentUser } from "@/lib/session";
import { formatPrice } from "@/lib/constants";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Star, Check, ShieldCheck, Truck, RotateCcw, ArrowRight } from "lucide-react";
import Link from "next/link";

export const revalidate = 60;

type Params = { slug: string };

// ── generateMetadata ──────────────────────────────────────────
export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await db.product.findUnique({
    where: { slug },
    include: { images: { take: 1, orderBy: { position: "asc" } }, category: true },
  });
  if (!product || !product.isActive) {
    return { title: "Product not found" };
  }
  const title = `${product.name} — OBSIDIAN`;
  const description =
    product.description.split(".")[0].trim() + "." || product.description;
  const image = product.images[0]?.url;
  return {
    title,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title,
      description,
      type: "website",
      ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();

  const product = await db.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: { id: "asc" } },
      category: { select: { id: true, name: true, slug: true } },
      reviews: {
        where: { isApproved: true },
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true, avatarUrl: true } } },
      },
    },
  });

  if (!product || !product.isActive) notFound();

  const features: string[] = safeParseArray(product.features);
  const specs: Record<string, string> = safeParseObject(product.specs);

  // Related products (same category, exclude current)
  const related = await db.product.findMany({
    where: {
      isActive: true,
      categoryId: product.categoryId,
      NOT: { id: product.id },
    },
    take: 4,
    orderBy: { createdAt: "desc" },
    include: {
      images: { take: 1, orderBy: { position: "asc" } },
      category: { select: { name: true, slug: true } },
    },
  });

  const relatedCards = related.map((p) => ({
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

  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  const siteUrl = process.env.APP_URL || "http://localhost:3000";
  const imageUrl = product.images[0]?.url;

  // JSON-LD structured data
  const jsonLd = {
    "@context": "https://schema.org/",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.sku,
    brand: { "@type": "Brand", name: "OBSIDIAN" },
    category: product.category?.name,
    ...(imageUrl
      ? { image: imageUrl.startsWith("http") ? imageUrl : `${siteUrl}${imageUrl}` }
      : {}),
    offers: {
      "@type": "Offer",
      priceCurrency: product.currency || "USD",
      price: product.price,
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: `${siteUrl}/products/${product.slug}`,
      ...(product.compareAtPrice
        ? { priceValidUntil: new Date(Date.now() + 30 * 86400_000).toISOString().split("T")[0] }
        : {}),
    },
    ...(product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  return (
    <StorefrontShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb */}
      <div className="border-b border-black/5 bg-white pt-24">
        <div className="mx-auto max-w-7xl px-5 py-4 sm:px-8">
          <Breadcrumb>
            <BreadcrumbList className="text-xs">
              <BreadcrumbItem>
                <BreadcrumbLink href="/">Home</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="/products">Collection</BreadcrumbLink>
              </BreadcrumbItem>
              {product.category && (
                <>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbLink href={`/products?category=${product.category.slug}`}>
                      {product.category.name}
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                </>
              )}
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{product.name}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </div>

      {/* Detail: two-column layout */}
      <section className="bg-background py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            {/* Gallery */}
            <ProductGallery
              images={product.images.map((i) => ({ id: i.id, url: i.url, altText: i.altText }))}
              name={product.name}
            />

            {/* Buy box */}
            <div className="lg:py-2">
              {product.category && (
                <Link
                  href={`/products?category=${product.category.slug}`}
                  className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)] hover:underline"
                >
                  {product.category.name}
                </Link>
              )}
              <h1 className="mt-2 text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                {product.name}
              </h1>

              {/* Rating + SKU */}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <div className="flex items-center gap-1.5">
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-4 w-4 ${
                          n <= Math.round(product.rating)
                            ? "fill-[var(--obs-gold)] text-[var(--obs-gold)]"
                            : "fill-muted text-muted-foreground/40"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-muted-foreground">
                    {product.rating.toFixed(1)} · {product.reviewCount}{" "}
                    {product.reviewCount === 1 ? "review" : "reviews"}
                  </span>
                </div>
                <span className="h-3 w-px bg-border" />
                <span className="text-xs uppercase tracking-wide-luxe text-muted-foreground">
                  SKU · {product.sku}
                </span>
              </div>

              <p className="mt-5 text-pretty text-[15px] leading-relaxed text-muted-foreground">
                {product.description}
              </p>

              <Separator className="my-6" />

              <AddToCart
                productId={product.id}
                productName={product.name}
                basePrice={product.price}
                compareAtPrice={product.compareAtPrice}
                stock={product.stock}
                variants={product.variants.map((v) => ({
                  id: v.id,
                  name: v.name,
                  value: v.value,
                  priceAdjustment: v.priceAdjustment,
                  stock: v.stock,
                }))}
              />

              {/* Features list */}
              {features.length > 0 && (
                <div className="mt-7">
                  <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
                    Highlights
                  </p>
                  <ul className="mt-3 grid gap-2.5">
                    {features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm">
                        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--obs-purple)]/10 text-[var(--obs-purple)]">
                          <Check className="h-3 w-3" />
                        </span>
                        <span className="text-foreground/80">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Service strip */}
              <div className="mt-7 grid grid-cols-3 gap-3 rounded-2xl border border-border bg-white p-4 text-center">
                <ServiceItem icon={<Truck className="h-4 w-4" />} label="Free shipping" />
                <ServiceItem icon={<ShieldCheck className="h-4 w-4" />} label="3-yr warranty" />
                <ServiceItem icon={<RotateCcw className="h-4 w-4" />} label="30-day returns" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs: Description / Specs / Reviews */}
      <section className="border-t border-black/5 bg-white py-14">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <Tabs defaultValue="description" className="w-full">
            <TabsList className="grid w-full grid-cols-3 rounded-full bg-muted/60 p-1">
              <TabsTrigger value="description" className="rounded-full text-xs uppercase tracking-wide-luxe data-[state=active]:bg-white">
                Description
              </TabsTrigger>
              <TabsTrigger value="specs" className="rounded-full text-xs uppercase tracking-wide-luxe data-[state=active]:bg-white">
                Specifications
              </TabsTrigger>
              <TabsTrigger value="reviews" className="rounded-full text-xs uppercase tracking-wide-luxe data-[state=active]:bg-white">
                Reviews ({product.reviewCount})
              </TabsTrigger>
            </TabsList>

            {/* Description */}
            <TabsContent value="description" className="mt-8">
              <p className="text-pretty text-[15px] leading-relaxed text-muted-foreground">
                {product.description}
              </p>
              {features.length > 0 && (
                <div className="mt-6">
                  <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
                    Engineered with
                  </p>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm">
                        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--obs-purple)]/10 text-[var(--obs-purple)]">
                          <Check className="h-3 w-3" />
                        </span>
                        <span className="text-foreground/80">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </TabsContent>

            {/* Specs */}
            <TabsContent value="specs" className="mt-8">
              {Object.keys(specs).length === 0 ? (
                <p className="text-sm text-muted-foreground">No specifications listed.</p>
              ) : (
                <dl className="overflow-hidden rounded-2xl border border-border">
                  {Object.entries(specs).map(([key, value], i) => (
                    <div
                      key={key}
                      className={`grid grid-cols-[160px_1fr] gap-4 px-4 py-3 text-sm ${
                        i % 2 === 0 ? "bg-muted/30" : "bg-white"
                      }`}
                    >
                      <dt className="font-medium uppercase tracking-wide-luxe text-muted-foreground text-[11px] pt-0.5">
                        {key}
                      </dt>
                      <dd className="text-foreground/80">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </TabsContent>

            {/* Reviews */}
            <TabsContent value="reviews" className="mt-8 space-y-6">
              <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-5xl font-semibold tracking-tight">
                      {product.rating.toFixed(1)}
                    </p>
                    <div className="mt-1 flex justify-center">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-3.5 w-3.5 ${
                            n <= Math.round(product.rating)
                              ? "fill-[var(--obs-gold)] text-[var(--obs-gold)]"
                              : "fill-muted text-muted-foreground/40"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {product.reviewCount} {product.reviewCount === 1 ? "review" : "reviews"}
                    </p>
                  </div>
                </div>
                <div className="flex-1">
                  <ReviewForm productId={product.id} isLoggedIn={!!user} />
                </div>
              </div>

              <Separator />

              {/* Review list */}
              {product.reviews.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-8 text-center">
                  <p className="text-sm font-medium text-foreground">No reviews yet — be the first.</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Share your experience with this piece.
                  </p>
                </div>
              ) : (
                <ul className="space-y-5">
                  {product.reviews.map((r) => (
                    <li
                      key={r.id}
                      className="rounded-2xl border border-border bg-white p-5"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[var(--obs-blue)] via-[var(--obs-purple)] to-[var(--obs-pink)] text-xs font-semibold text-white">
                            {(r.user?.name || "A").charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground">
                              {r.user?.name || "Anonymous"}
                            </p>
                            <div className="mt-0.5 flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Star
                                  key={n}
                                  className={`h-3 w-3 ${
                                    n <= r.rating
                                      ? "fill-[var(--obs-gold)] text-[var(--obs-gold)]"
                                      : "fill-muted text-muted-foreground/40"
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                        <time className="text-xs text-muted-foreground" dateTime={r.createdAt.toISOString()}>
                          {new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </time>
                      </div>
                      <p className="mt-3 text-sm font-semibold text-foreground">{r.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{r.comment}</p>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* Related products */}
      {relatedCards.length > 0 && (
        <section className="bg-background py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mb-8 flex items-end justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
                  Continue
                </p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                  You may also covet
                </h2>
              </div>
              <Link
                href={product.category ? `/products?category=${product.category.slug}` : "/products"}
                className="group inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide-luxe text-foreground hover:text-[var(--obs-purple)]"
              >
                More in {product.category?.name || "Collection"}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-4">
              {relatedCards.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Price-hint for SEO/structured data fallback (hidden visually but readable to crawlers) */}
      <span className="sr-only">
        {product.name} — {formatPrice(product.price)}
        {product.compareAtPrice && product.compareAtPrice > product.price
          ? ` (was ${formatPrice(product.compareAtPrice)})`
          : ""}
      </span>
    </StorefrontShell>
  );
}

function ServiceItem({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--obs-purple)]/10 text-[var(--obs-purple)]">
        {icon}
      </span>
      <span className="text-[11px] font-medium uppercase tracking-wide-luxe text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

function safeParseArray(s: string): string[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function safeParseObject(s: string): Record<string, string> {
  try {
    const v = JSON.parse(s);
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
