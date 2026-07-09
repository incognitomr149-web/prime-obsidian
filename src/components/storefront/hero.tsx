"use client";

import Link from "next/link";
import { ArrowRight, Cpu, Gem, Sparkles, ChevronDown } from "lucide-react";

export function Hero() {
  return (
    <section className="obs-hero-gradient relative isolate overflow-hidden">
      {/* Animated swirling gradient blobs */}
      <div className="pointer-events-none absolute inset-0 -z-0">
        <div className="absolute -left-[10%] top-[8%] h-[42rem] w-[42rem] rounded-full bg-[var(--obs-blue)] opacity-40 blur-[120px] animate-float-slow" />
        <div className="absolute right-[-8%] top-[2%] h-[38rem] w-[38rem] rounded-full bg-[var(--obs-purple)] opacity-45 blur-[120px] animate-float-slower" />
        <div className="absolute bottom-[-12%] left-[28%] h-[40rem] w-[40rem] rounded-full bg-[var(--obs-pink)] opacity-30 blur-[130px] animate-drift" />
        <div className="absolute left-[55%] top-[40%] h-[26rem] w-[26rem] rounded-full bg-[#6d4aff] opacity-30 blur-[110px] animate-float-slow" />
      </div>

      {/* Fine grain noise overlay */}
      <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay" />

      {/* Soft top vignette for header legibility */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/40 to-transparent" />

      {/* Content */}
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-7xl flex-col items-center justify-center px-5 pb-40 pt-36 text-center sm:px-8">
        {/* Eyebrow */}
        <div className="animate-fade-up mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[11px] font-medium uppercase tracking-wide-luxe text-white/70 backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-[var(--obs-gold)]" />
          <span>The 2026 Signature Collection</span>
          <span className="mx-1 h-1 w-1 rounded-full bg-white/30" />
          <span className="text-white/50">Now unveiling</span>
        </div>

        {/* Headline */}
        <h1
          className="animate-fade-up max-w-5xl text-balance text-5xl font-semibold leading-[0.95] tracking-tight text-white sm:text-7xl lg:text-[5.5rem]"
          style={{ animationDelay: "80ms" }}
        >
          <span className="gradient-text-aurora">Crafted.</span>{" "}
          <span className="gradient-text-aurora">Curated.</span>{" "}
          <span className="gradient-text-aurora">Coveted.</span>
        </h1>

        <p
          className="animate-fade-up mt-7 max-w-xl text-pretty text-base font-light leading-relaxed text-white/70 sm:text-lg"
          style={{ animationDelay: "160ms" }}
        >
          Discover a new standard for luxury technology accessories — engineered in titanium,
          carbon and full-grain leather, considered to the last detail.
        </p>

        {/* Buttons */}
        <div
          className="animate-fade-up mt-10 flex flex-col items-center gap-3 sm:flex-row"
          style={{ animationDelay: "240ms" }}
        >
          <Link
            href="/products"
            className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-8 py-3.5 text-[13px] font-semibold uppercase tracking-wide-luxe text-[var(--obs-deep)] shadow-luxe transition hover:shadow-luxe-lg hover:brightness-95"
          >
            Explore Collection
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/about"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/5 px-8 py-3.5 text-[13px] font-semibold uppercase tracking-wide-luxe text-white backdrop-blur-md transition hover:bg-white/10"
          >
            Learn More
          </Link>
        </div>

        {/* Trust strip */}
        <div
          className="animate-fade-up mt-14 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[11px] uppercase tracking-wide-luxe text-white/45"
          style={{ animationDelay: "320ms" }}
        >
          <span>Free worldwide shipping</span>
          <span className="hidden h-3 w-px bg-white/20 sm:block" />
          <span>3-year warranty</span>
          <span className="hidden h-3 w-px bg-white/20 sm:block" />
          <span>30-day returns</span>
        </div>
      </div>

      {/* Two floating glass feature cards — overlapping hero into light section */}
      <div className="relative z-20 mx-auto -mt-24 max-w-6xl px-5 sm:px-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <FeatureCard
            icon={<Cpu className="h-6 w-6" />}
            title="Signature Devices"
            text="Where engineering meets artistry — reference-grade audio, wearables and workspace instruments."
            href="/products?filter=featured"
            cta="Discover"
            delay="360ms"
          />
          <FeatureCard
            icon={<Gem className="h-6 w-6" />}
            title="Curated Essentials"
            text="Build a wardrobe of refined tech — leather, carbon and titanium, edited to perfection."
            href="/products"
            cta="Explore"
            delay="440ms"
          />
        </div>
      </div>

      {/* Scroll cue */}
      <div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 hidden justify-center sm:flex">
        <ChevronDown className="h-5 w-5 animate-pulse text-white/40" />
      </div>
    </section>
  );
}

function FeatureCard({
  icon,
  title,
  text,
  href,
  cta,
  delay,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  href: string;
  cta: string;
  delay: string;
}) {
  return (
    <Link
      href={href}
      className="group glass-frost animate-fade-up relative flex flex-col gap-3 rounded-3xl p-7 text-left transition-transform duration-500 hover:-translate-y-1"
      style={{ animationDelay: delay }}
    >
      <div className="flex items-center justify-between">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-white/20 to-white/5 text-white ring-1 ring-white/20">
          {icon}
        </span>
        <ArrowRight className="h-5 w-5 text-white/50 transition-all group-hover:translate-x-1 group-hover:text-white" />
      </div>
      <h3 className="mt-2 text-xl font-semibold tracking-tight text-white">{title}</h3>
      <p className="text-sm leading-relaxed text-white/65">{text}</p>
      <span className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide-luxe text-[var(--obs-gold)]">
        {cta}
        <span className="h-px w-5 bg-[var(--obs-gold)]/60 transition-all group-hover:w-8" />
      </span>
    </Link>
  );
}
