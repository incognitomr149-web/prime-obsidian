import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { Quote, ArrowRight } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Press — OBSIDIAN",
  description:
    "What the world is saying about OBSIDIAN — press coverage, awards, and the press kit.",
  alternates: { canonical: "/press" },
  openGraph: {
    title: "Press — OBSIDIAN",
    description: "What the world is saying about OBSIDIAN.",
  },
};

const QUOTES = [
  {
    quote:
      "OBSIDIAN has done the unthinkable — made technology feel like heirloom. The headphones alone justify the entire category.",
    source: "WIRED",
    detail: "Design Awards 2026",
  },
  {
    quote:
      "A study in restraint. The Chrono S is what happens when a smartwatch refuses to shout.",
    source: "The Verge",
    detail: "Wearable of the Year",
  },
  {
    quote:
      "If Apple made a keyboard with the soul of a fountain pen, it would be the Titan.",
    source: "Monocle",
    detail: "Issue 178",
  },
];

const AWARDS = [
  { year: "2026", title: "Red Dot: Best of the Best", detail: "Obsidian Pro ANC Headphones" },
  { year: "2025", title: "iF Design Award", detail: "Chrono S Smartwatch" },
  { year: "2025", title: "Wallpaper* Design Award", detail: "Best New Tech" },
  { year: "2024", title: "Fast Company Innovation by Design", detail: "Honoree" },
];

export default function PressPage() {
  return (
    <StorefrontShell>
      {/* Hero */}
      <section className="obs-hero-gradient relative overflow-hidden pt-36 pb-24 text-white sm:pt-44 sm:pb-32">
        <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" />
        <div className="relative mx-auto max-w-4xl px-5 text-center sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-gold)]">
            Press
          </p>
          <h1 className="mt-4 text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            <span className="gradient-text-aurora">
              What the world is saying.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-relaxed text-white/65">
            Reviews, awards, and the writers who've taken the time to hold an OBSIDIAN
            piece in their hands.
          </p>
        </div>
      </section>

      {/* Quotes */}
      <section className="bg-background py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-6 lg:grid-cols-3">
            {QUOTES.map((q, i) => (
              <article
                key={i}
                className="glass-frost-light flex flex-col rounded-3xl p-8"
              >
                <Quote className="h-7 w-7 text-[var(--obs-purple)]" />
                <p className="mt-4 flex-1 text-pretty text-[15px] font-medium leading-relaxed text-foreground">
                  {q.quote}
                </p>
                <div className="mt-6 flex items-center gap-3 text-sm">
                  <span className="font-semibold text-foreground">{q.source}</span>
                  <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
                  <span className="text-muted-foreground">{q.detail}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Awards */}
      <section className="bg-[var(--obs-deep)] py-20 text-white sm:py-28">
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-gold)]">
            Recognition
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Awards & honours
          </h2>
          <div className="mt-10 divide-y divide-white/10 border-y border-white/10">
            {AWARDS.map((a, i) => (
              <div
                key={i}
                className="flex items-baseline justify-between gap-6 py-5"
              >
                <div className="flex items-baseline gap-4">
                  <span className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-gold)]">
                    {a.year}
                  </span>
                  <div>
                    <p className="text-base font-semibold text-white">{a.title}</p>
                    <p className="mt-0.5 text-sm text-white/55">{a.detail}</p>
                  </div>
                </div>
                <span className="text-xs uppercase tracking-wide-luxe text-white/40">
                  Awarded
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Press kit */}
      <section className="bg-background py-20 sm:py-28">
        <div className="mx-auto max-w-3xl px-5 text-center sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
            For journalists
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Press kit & enquiries
          </h2>
          <p className="mt-4 text-pretty text-sm leading-relaxed text-muted-foreground">
            High-resolution imagery, brand guidelines, founder bios, and review units
            available on request. We aim to respond to all press enquiries within 48
            hours.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/contact"
              className="group inline-flex items-center gap-2 rounded-full bg-foreground px-7 py-3.5 text-[12px] font-semibold uppercase tracking-wide-luxe text-background transition hover:opacity-90"
            >
              Request press kit
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="mailto:press@obsidian.example.com"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-7 py-3.5 text-[12px] font-semibold uppercase tracking-wide-luxe text-foreground transition hover:border-foreground/30"
            >
              press@obsidian.example.com
            </a>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
