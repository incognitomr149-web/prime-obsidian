import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Two-column premium auth layout: dark gradient panel on the left (desktop)
 * with brand statement + testimonial, white card on the right with the form.
 * Falls back to a single-column on mobile.
 */
export function AuthSplitLayout({
  children,
  eyebrow = "OBSIDIAN · MEMBER",
  headline = "Crafted. Curated. Coveted.",
  sub = "Members unlock priority allocations, atelier previews and lifetime concierge.",
  quote,
}: {
  children: React.ReactNode;
  eyebrow?: string;
  headline?: string;
  sub?: string;
  quote?: { body: string; author: string; title: string };
}) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[1.05fr_1fr]">
      {/* Dark gradient side */}
      <aside className="relative hidden overflow-hidden bg-[var(--obs-deep)] lg:block">
        <div className="obs-hero-gradient absolute inset-0" />
        <div className="bg-noise absolute inset-0 opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-tr from-[var(--obs-deep)]/80 via-transparent to-transparent" />

        {/* Floating orbs */}
        <div className="pointer-events-none absolute -left-32 top-1/3 h-72 w-72 animate-float-slow rounded-full bg-[var(--obs-purple)]/40 blur-3xl" />
        <div className="pointer-events-none absolute bottom-10 right-10 h-56 w-56 animate-float-slower rounded-full bg-[var(--obs-pink)]/30 blur-3xl" />

        <div className="relative z-10 flex h-full flex-col justify-between p-12 xl:p-16">
          <Link href="/" className="inline-flex items-center gap-2.5 text-white">
            <span className="grid h-9 w-9 place-items-center rounded-md bg-white/10 ring-1 ring-white/25">
              <span className="block h-3 w-3 rotate-45 bg-gradient-to-br from-white via-[#d8b6ff] to-[#ffb3c0]" />
            </span>
            <span className="text-[15px] font-semibold tracking-luxe">OBSIDIAN</span>
          </Link>

          <div className="max-w-md">
            <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-gold)]">
              {eyebrow}
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.1] tracking-tight text-white xl:text-5xl">
              {headline}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-white/65">{sub}</p>
          </div>

          {quote && (
            <figure className="glass-frost max-w-md rounded-2xl p-5">
              <blockquote className="text-sm leading-relaxed text-white/85">“{quote.body}”</blockquote>
              <figcaption className="mt-3 flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[var(--obs-blue)] to-[var(--obs-purple)] text-xs font-semibold text-white">
                  {quote.author.slice(0, 1)}
                </span>
                <span className="text-xs">
                  <span className="block font-medium text-white">{quote.author}</span>
                  <span className="text-white/55">{quote.title}</span>
                </span>
              </figcaption>
            </figure>
          )}
        </div>
      </aside>

      {/* Light form side */}
      <main className="relative flex items-center justify-center bg-background px-5 py-10 sm:px-8 lg:px-16">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--obs-purple)]/30 to-transparent" />
        <div className="w-full max-w-md">{children}</div>
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[var(--obs-pink)]/30 to-transparent" />
      </main>
    </div>
  );
}

export function AuthCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("glass-frost-light rounded-2xl border border-black/5 p-6 shadow-luxe sm:p-8", className)}>
      {children}
    </div>
  );
}

export function AuthEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
      {children}
    </p>
  );
}
