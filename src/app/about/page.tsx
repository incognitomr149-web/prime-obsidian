import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { ArrowRight, Hammer, Gem, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Atelier — The OBSIDIAN Story",
  description:
    "Step inside the OBSIDIAN atelier. Every piece is hand-assembled from grade-5 titanium, aerospace aluminium, full-grain Italian leather and carbon fibre.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "Atelier — OBSIDIAN",
    description:
      "Reference-grade technology accessories, hand-assembled in titanium, carbon and leather.",
  },
};

const MATERIALS = [
  { name: "Grade-5 Titanium", note: "Aerospace-grade, milled to 0.01mm tolerance." },
  { name: "Aerospace Aluminium", note: "Anodised in our signature obsidian finish." },
  { name: "Full-grain Italian Leather", note: "Tanned in Santa Croce, patinaed by use." },
  { name: "Carbon Fibre", note: "5-layer weave, hand-laid for strength-to-weight." },
  { name: "Sapphire Crystal", note: "Mohs 9 — second only to diamond in hardness." },
  { name: "Beryllium Drivers", note: "Lighter, stiffer, faster than any alternative." },
];

const TIMELINE = [
  { year: "2012", title: "The first sketch", text: "Two engineers, one designer, and a single obsession: make a headphone that felt like an heirloom." },
  { year: "2015", title: "Atelier opens", text: "We found a workshop in the old textile district — sixteen windows, north light, perfect for hands." },
  { year: "2018", title: "First drop", text: "300 numbered headphones. Sold out in nine days. The letter began." },
  { year: "2022", title: "Six disciplines", text: "Audio, wearables, workspace, power, mobile, travel — the full collection." },
  { year: "2026", title: "OBSIDIAN today", text: "14 atelier years. 60,000 pieces in the world. One standard: refusal." },
];

export default function AboutPage() {
  return (
    <StorefrontShell>
      {/* Hero */}
      <section className="obs-hero-gradient relative overflow-hidden pt-36 pb-24 text-white sm:pt-44 sm:pb-32">
        <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" />
        <div className="relative mx-auto max-w-4xl px-5 text-center sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-gold)]">
            The Atelier
          </p>
          <h1 className="mt-4 text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            <span className="gradient-text-aurora">
              Obsession, made tangible.
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-pretty text-base leading-relaxed text-white/65">
            Every OBSIDIAN piece begins as a question: how far can a material be pushed
            before it becomes art? We answer in titanium, leather, carbon and sapphire —
            assembled by hand, tested to refusal.
          </p>
        </div>
      </section>

      {/* Craft pillars */}
      <section className="bg-background py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            <Pillar
              icon={<Hammer className="h-6 w-6" />}
              title="Hand-assembled"
              text="No piece leaves the atelier without passing through human hands. We mill, we stitch, we listen — then we ship."
            />
            <Pillar
              icon={<Gem className="h-6 w-6" />}
              title="Material truth"
              text="We use only what we can defend: grade-5 titanium, full-grain leather, sapphire, carbon. No veneers, no shortcuts."
            />
            <Pillar
              icon={<ShieldCheck className="h-6 w-6" />}
              title="Tested to refusal"
              text="Every component is stressed past its rated limit. If it survives, it ships. If it doesn't, we redesign."
            />
          </div>
        </div>
      </section>

      {/* Materials grid */}
      <section className="bg-[var(--obs-deep)] py-20 text-white sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-gold)]">
            The palette
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Six materials. One standard.
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-white/55">
            We work only with what we'd choose for ourselves. Each material earns its
            place by what it survives in the atelier.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MATERIALS.map((m, i) => (
              <div
                key={m.name}
                className="glass-frost group rounded-2xl p-6 transition-all duration-500 hover:shadow-luxe-lg"
              >
                <span className="text-[10px] font-semibold uppercase tracking-luxe text-[var(--obs-gold)]">
                  0{i + 1}
                </span>
                <p className="mt-2 text-lg font-semibold text-white">{m.name}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-white/55">{m.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="bg-background py-20 sm:py-28">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
            The journey
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Fourteen atelier years
          </h2>
          <ol className="mt-10 space-y-8 border-l-2 border-border pl-8">
            {TIMELINE.map((t) => (
              <li key={t.year} className="relative">
                <span className="absolute -left-[41px] grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-[var(--obs-blue)] via-[var(--obs-purple)] to-[var(--obs-pink)] text-[10px] font-semibold text-white shadow">
                  <Sparkles className="h-3 w-3" />
                </span>
                <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
                  {t.year}
                </p>
                <h3 className="mt-1 text-xl font-semibold tracking-tight">{t.title}</h3>
                <p className="mt-1.5 text-pretty text-sm leading-relaxed text-muted-foreground">
                  {t.text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="obs-hero-gradient relative overflow-hidden py-24 text-center text-white sm:py-32">
        <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" />
        <div className="relative mx-auto max-w-3xl px-5 sm:px-8">
          <h2 className="text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            <span className="gradient-text-aurora">Begin your collection.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-pretty text-white/65">
            Explore the full OBSIDIAN collection, or speak to the concierge for a
            private viewing.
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
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-8 py-3.5 text-[13px] font-semibold uppercase tracking-wide-luxe text-white backdrop-blur-md transition hover:bg-white/10"
            >
              Contact Concierge
            </Link>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}

function Pillar({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-3xl border border-black/5 bg-white p-8 shadow-sm">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-[var(--obs-blue)]/10 via-[var(--obs-purple)]/10 to-[var(--obs-pink)]/10 text-[var(--obs-purple)]">
        {icon}
      </span>
      <h3 className="mt-5 text-xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">{text}</p>
    </div>
  );
}
