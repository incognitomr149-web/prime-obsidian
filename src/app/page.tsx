import Link from "next/link";
import { db } from "@/lib/db";
import { SiteHeader } from "@/components/storefront/site-header";
import { SiteFooter } from "@/components/storefront/site-footer";
import { Hero } from "@/components/storefront/hero";
import { ProductCard } from "@/components/storefront/product-card";
import { ArrowRight, ShieldCheck, Truck, RotateCcw, Sparkles, Quote } from "lucide-react";

export const revalidate = 60;

export default async function Home() {
  const [featured, limited, categories] = await Promise.all([
    db.product.findMany({
      where: { isActive: true, isFeatured: true },
      include: { images: { take: 1 }, category: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    db.product.findMany({
      where: { isActive: true, isLimited: true },
      include: { images: { take: 1 }, category: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    db.category.findMany({ take: 6, orderBy: { name: "asc" } }),
  ]);

  const featuredCards = featured.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    rating: p.rating,
    reviewCount: p.reviewCount,
    image: p.images[0]?.url ?? "/products/headphones.png",
    isLimited: p.isLimited,
    isFeatured: p.isFeatured,
    category: p.category,
  }));

  const limitedCards = limited.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    rating: p.rating,
    reviewCount: p.reviewCount,
    image: p.images[0]?.url ?? "/products/watch.png",
    isLimited: p.isLimited,
    isFeatured: p.isFeatured,
    category: p.category,
  }));

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">
        <Hero />

        {/* Materials marquee */}
        <section className="border-y border-black/5 bg-white py-5">
          <div className="relative flex overflow-hidden">
            <div className="flex shrink-0 animate-marquee items-center gap-12 pr-12">
              {[...MARQUEE, ...MARQUEE].map((m, i) => (
                <span
                  key={i}
                  className="flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-luxe text-foreground/40"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--obs-purple)]" />
                  {m}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Latest Drops — maps screenshot "LIVE FEED" */}
        <section className="bg-background py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <SectionHeader
              eyebrow="Live Feed"
              title="Latest Drops"
              sub="Freshly unveiled instruments, edited by our atelier."
              action={{ href: "/products", label: "Show all" }}
            />
            <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {featuredCards.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>

        {/* Category showcase */}
        <section className="bg-[var(--obs-deep)] py-20 text-white sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <SectionHeader
              eyebrow="The Collection"
              title="Shop by discipline"
              sub="Six categories. One obsession with material truth."
              dark
            />
            <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
              {categories.map((c, i) => (
                <Link
                  key={c.id}
                  href={`/products?category=${c.slug}`}
                  className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/10 bg-white/5"
                >
                  <div
                    className="absolute inset-0 opacity-50 transition group-hover:opacity-70"
                    style={{
                      background: `radial-gradient(at 50% 30%, ${CAT_GRADIENTS[i % CAT_GRADIENTS.length]} 0%, transparent 70%)`,
                    }}
                  />
                  <div className="absolute inset-0 flex flex-col justify-end p-4">
                    <span className="text-[10px] font-medium uppercase tracking-wide-luxe text-[var(--obs-gold)]">
                      0{i + 1}
                    </span>
                    <span className="mt-1 text-sm font-semibold tracking-tight text-white">
                      {c.name}
                    </span>
                    <span className="mt-1 flex items-center gap-1 text-[11px] text-white/50 transition group-hover:text-white/80">
                      Explore <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Upcoming / New Arrivals — maps screenshot "UPCOMING" */}
        <section className="obs-hero-gradient relative overflow-hidden py-20 sm:py-28">
          <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" />
          <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
            <SectionHeader
              eyebrow="Upcoming"
              title="New & limited arrivals"
              sub="Reserved for the few. Numbered, signed, gone."
              action={{ href: "/products?filter=limited", label: "Show all" }}
              dark
            />
            <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {limitedCards.map((p) => (
                <ProductCard key={p.id} product={p} variant="dark" />
              ))}
              {limitedCards.length === 0 &&
                featuredCards.slice(4, 8).map((p) => (
                  <ProductCard key={p.id} product={p} variant="dark" />
                ))}
            </div>
          </div>
        </section>

        {/* Craft / materials story */}
        <section className="bg-background py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
                The Atelier
              </p>
              <h2 className="mt-3 text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
                Obsession, made tangible.
              </h2>
              <p className="mt-5 max-w-md text-pretty text-base leading-relaxed text-muted-foreground">
                Every OBSIDIAN piece begins as a question: how far can a material be pushed before
                it becomes art? We answer in grade-5 titanium, aerospace aluminium, full-grain
                Italian leather and carbon fibre — assembled by hand, tested to refusal.
              </p>
              <div className="mt-8 grid grid-cols-3 gap-4">
                <Stat value="14" label="Atelier years" />
                <Stat value="3-yr" label="Warranty" />
                <Stat value="100%" label="Audited supply" />
              </div>
              <Link
                href="/about"
                className="group mt-8 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide-luxe text-foreground"
              >
                Visit the atelier
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
            <div className="relative">
              <div className="glass-frost-light relative aspect-[4/5] overflow-hidden rounded-3xl">
                <img
                  src="/products/headphones.png"
                  alt="OBSIDIAN craftsmanship"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[var(--obs-deep)]/40 to-transparent" />
              </div>
              <div className="glass-frost absolute -bottom-6 -left-6 hidden w-56 rounded-2xl p-5 sm:block">
                <p className="text-3xl font-semibold text-white">0.01mm</p>
                <p className="mt-1 text-xs text-white/65">
                  Tolerance on every milled titanium component.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Service guarantees */}
        <section className="border-t border-black/5 bg-[var(--obs-deep)] py-16 text-white">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-5 sm:px-8 md:grid-cols-3">
            <Guarantee icon={<Truck className="h-6 w-6" />} title="Free worldwide shipping" text="Insured, tracked, carbon-offset on every order over $150." />
            <Guarantee icon={<ShieldCheck className="h-6 w-6" />} title="3-year atelier warranty" text="Covered against material and manufacturing defect." />
            <Guarantee icon={<RotateCcw className="h-6 w-6" />} title="30-day returns" text="Not in love? Send it back, no questions, within 30 days." />
          </div>
        </section>

        {/* Press quote */}
        <section className="bg-background py-20 sm:py-28">
          <div className="mx-auto max-w-4xl px-5 text-center sm:px-8">
            <Quote className="mx-auto h-8 w-8 text-[var(--obs-purple)]" />
            <p className="mt-6 text-balance text-2xl font-medium leading-snug tracking-tight sm:text-3xl">
              “OBSIDIAN has done the unthinkable — made technology feel like heirloom. The
              headphones alone justify the entire category.”
            </p>
            <div className="mt-6 flex items-center justify-center gap-3 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">WIRED</span>
              <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
              <span>Design Awards 2026</span>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="obs-hero-gradient relative overflow-hidden py-24 sm:py-32">
          <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" />
          <div className="relative mx-auto max-w-3xl px-5 text-center sm:px-8">
            <h2 className="text-balance text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
              Begin your collection.
            </h2>
            <p className="mx-auto mt-4 max-w-md text-pretty text-white/65">
              Join the atelier letter for early access to limited drops and signature releases.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/products"
                className="group inline-flex items-center gap-2 rounded-full bg-white px-8 py-3.5 text-[13px] font-semibold uppercase tracking-wide-luxe text-[var(--obs-deep)] shadow-luxe transition hover:shadow-luxe-lg"
              >
                Explore Collection
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/account"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-8 py-3.5 text-[13px] font-semibold uppercase tracking-wide-luxe text-white backdrop-blur-md transition hover:bg-white/10"
              >
                Create account
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

const MARQUEE = [
  "Grade-5 Titanium",
  "Aerospace Aluminium",
  "Full-grain Italian Leather",
  "Carbon Fibre",
  "Sapphire Crystal",
  "Beryllium Drivers",
  "Hand-assembled",
];

const CAT_GRADIENTS = [
  "rgba(71,118,230,0.6)",
  "rgba(142,84,233,0.6)",
  "rgba(255,83,112,0.55)",
  "rgba(109,74,255,0.6)",
  "rgba(71,118,230,0.5)",
  "rgba(232,200,122,0.5)",
];

function SectionHeader({
  eyebrow,
  title,
  sub,
  action,
  dark,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
  action?: { href: string; label: string };
  dark?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p
          className={`text-[11px] font-semibold uppercase tracking-luxe ${
            dark ? "text-[var(--obs-gold)]" : "text-[var(--obs-purple)]"
          }`}
        >
          {eyebrow}
        </p>
        <h2
          className={`mt-2 text-3xl font-semibold tracking-tight sm:text-4xl ${
            dark ? "text-white" : "text-foreground"
          }`}
        >
          {title}
        </h2>
        {sub && (
          <p className={`mt-2 text-sm ${dark ? "text-white/55" : "text-muted-foreground"}`}>
            {sub}
          </p>
        )}
      </div>
      {action && (
        <Link
          href={action.href}
          className={`group inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide-luxe ${
            dark ? "text-white/80 hover:text-white" : "text-foreground hover:text-[var(--obs-purple)]"
          }`}
        >
          {action.label}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="text-2xl font-semibold tracking-tight text-foreground">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function Guarantee({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="flex items-start gap-4">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-white ring-1 ring-white/15">
        {icon}
      </span>
      <div>
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="mt-1 text-sm text-white/55">{text}</p>
      </div>
    </div>
  );
}
