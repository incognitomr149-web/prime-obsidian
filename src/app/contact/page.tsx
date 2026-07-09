import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { ContactForm, ContactInfo } from "@/components/storefront/contact-form";

export const metadata: Metadata = {
  title: "Concierge — OBSIDIAN",
  description:
    "Speak with the OBSIDIAN concierge for private viewings, custom commissions, press enquiries, or any question about a piece.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Concierge — OBSIDIAN",
    description: "Private viewings, custom commissions, press — our concierge is yours.",
  },
};

export default function ContactPage() {
  return (
    <StorefrontShell>
      {/* Hero */}
      <section className="obs-hero-gradient relative overflow-hidden pt-36 pb-20 text-white sm:pt-44 sm:pb-24">
        <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" />
        <div className="relative mx-auto max-w-4xl px-5 text-center sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-gold)]">
            Concierge
          </p>
          <h1 className="mt-4 text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            <span className="gradient-text-aurora">
              At your service.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-relaxed text-white/65">
            Press, private commissions, gift sourcing, aftercare — whatever you need,
            our concierge replies within 24 hours.
          </p>
        </div>
      </section>

      {/* Form + info */}
      <section className="bg-background py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
          <ContactInfo />
          <ContactForm />
        </div>
      </section>

      {/* FAQ strip */}
      <section className="border-t border-black/5 bg-white py-16">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
            Common questions
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Before you write
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <FaqItem
              q="How long is shipping?"
              a="Free, tracked, carbon-offset shipping on every order over $150. Standard delivery is 3–5 business days; express options at checkout."
            />
            <FaqItem
              q="What is your return policy?"
              a="30 days, no questions. Items must be unworn and in original packaging. Custom commissions are final sale."
            />
            <FaqItem
              q="Is there a warranty?"
              a="Every OBSIDIAN piece carries a 3-year atelier warranty against material and manufacturing defect."
            />
            <FaqItem
              q="Can I commission a custom piece?"
              a="Yes. Tell us what you have in mind; our atelier will quote within five business days."
            />
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-foreground">{q}</h3>
      <p className="mt-1.5 text-pretty text-sm leading-relaxed text-muted-foreground">{a}</p>
    </div>
  );
}
