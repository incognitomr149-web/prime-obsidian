import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront/storefront-shell";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The terms governing your use of the OBSIDIAN website and the purchase of OBSIDIAN products.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <StorefrontShell>
      {/* Hero strip */}
      <section className="obs-hero-gradient relative overflow-hidden pt-32 pb-16 text-white sm:pt-36 sm:pb-20">
        <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" />
        <div className="relative mx-auto max-w-4xl px-5 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-gold)]">
            Legal
          </p>
          <h1 className="mt-3 text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            <span className="gradient-text-aurora">Terms of Service</span>
          </h1>
          <p className="mt-3 text-sm text-white/55">
            Last revised: January 2026 · OBSIDIAN Atelier
          </p>
        </div>
      </section>

      <section className="bg-background py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <div className="space-y-10 text-foreground/80">
            <Section title="1 · Acceptance">
              <p>
                By accessing or purchasing from obsidian.example.com you agree to these
                Terms. If you do not agree, please do not use the site.
              </p>
            </Section>

            <Section title="2 · Account">
              <p>
                You must be 18 or older to create an account. You are responsible for
                safeguarding your password and for all activity under your account.
                Notify us immediately of any unauthorised use.
              </p>
            </Section>

            <Section title="3 · Orders & pricing">
              <List
                items={[
                  "All orders are subject to acceptance and availability. We may decline or cancel any order.",
                  "Prices are listed in USD unless otherwise stated and may change without notice.",
                  "We reserve the right to limit quantities, particularly on limited-edition releases.",
                  "Custom commissions require a 50% deposit; the balance is due before dispatch.",
                ]}
              />
            </Section>

            <Section title="4 · Payment">
              <p>
                We accept major credit cards via Stripe and bKash for supported regions.
                Payment is authorised at checkout and captured at dispatch. Custom
                commissions follow a separate invoice schedule.
              </p>
            </Section>

            <Section title="5 · Shipping">
              <p>
                Free tracked shipping is included on orders over $150. Standard delivery
                is 3–5 business days; express options are available at checkout. OBSIDIAN
                is not liable for carrier delays once a package has left the atelier.
              </p>
            </Section>

            <Section title="6 · Returns">
              <p>
                Unworn items in original packaging may be returned within 30 days for a
                full refund. Custom commissions, monogrammed pieces, and final-sale items
                are non-returnable. Return shipping is free for clients in the United
                States.
              </p>
            </Section>

            <Section title="7 · Warranty">
              <p>
                Every OBSIDIAN piece carries a 3-year atelier warranty against material
                and manufacturing defect. Damage from misuse, unauthorised modification,
                or normal wear is not covered.
              </p>
            </Section>

            <Section title="8 · Intellectual property">
              <p>
                All content on this site — text, imagery, product designs, the OBSIDIAN
                name and mark — is the property of OBSIDIAN Atelier. You may not
                reproduce, distribute, or use any of it commercially without written
                permission.
              </p>
            </Section>

            <Section title="9 · Limitation of liability">
              <p>
                To the fullest extent permitted by law, OBSIDIAN is not liable for
                indirect, incidental, or consequential damages arising from the use of
                our products or site. Our maximum liability for any order is the amount
                paid for that order.
              </p>
            </Section>

            <Section title="10 · Governing law">
              <p>
                These Terms are governed by the laws of the State of New York, without
                regard to its conflict-of-laws principles. Any dispute will be resolved
                in the state or federal courts located in New York County.
              </p>
            </Section>

            <Section title="11 · Changes">
              <p>
                We may revise these Terms at any time. Continued use of the site after
                changes constitutes acceptance of the revised Terms.
              </p>
            </Section>

            <Section title="12 · Contact">
              <p>
                Questions? Write to <span className="font-medium">legal@obsidian.example.com</span>.
              </p>
            </Section>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((it, i) => (
        <li key={i} className="flex items-start gap-2.5">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--obs-purple)]" />
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}
