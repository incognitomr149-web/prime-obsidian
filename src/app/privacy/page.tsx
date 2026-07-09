import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront/storefront-shell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How OBSIDIAN collects, uses, and protects your personal information.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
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
            <span className="gradient-text-aurora">Privacy Policy</span>
          </h1>
          <p className="mt-3 text-sm text-white/55">
            Last revised: January 2026 · OBSIDIAN Atelier
          </p>
        </div>
      </section>

      <section className="bg-background py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <div className="space-y-10 text-foreground/80">
            <Section title="1 · Our commitment">
              <p>
                OBSIDIAN Atelier (“OBSIDIAN,” “we,” “us”) respects your privacy. This
                policy explains what information we collect, how we use it, and the
                choices you have. By using our website, you consent to the practices
                described here.
              </p>
            </Section>

            <Section title="2 · Information we collect">
              <p>We collect three categories of information:</p>
              <List
                items={[
                  "Account information — name, email, hashed password — when you create an account.",
                  "Order information — shipping address, payment method, order history — when you purchase.",
                  "Usage information — pages visited, products viewed, device type — collected via cookies and similar technologies.",
                ]}
              />
              <p>
                We never collect sensitive data such as full payment card numbers. Card
                data is handled exclusively by our payment processors (Stripe, bKash)
                under their PCI-DSS-compliant infrastructure.
              </p>
            </Section>

            <Section title="3 · How we use information">
              <List
                items={[
                  "To fulfil orders, process payments, and arrange shipping.",
                  "To provide account features — order history, wishlist, addresses.",
                  "To respond to concierge enquiries and provide aftercare.",
                  "To improve our products, website, and service (aggregated, anonymised).",
                  "With your consent, to send the Atelier Letter and limited-edition drop notices.",
                ]}
              />
            </Section>

            <Section title="4 · Cookies">
              <p>
                We use essential cookies to keep you signed in and to remember items in
                your bag. We use analytics cookies to understand how the site is used.
                You can disable non-essential cookies in your browser; the site will
                continue to function.
              </p>
            </Section>

            <Section title="5 · Sharing">
              <p>
                We share information only with the parties necessary to fulfil your
                order — payment processors, shipping carriers, and (where applicable)
                tax authorities. We never sell your personal information.
              </p>
            </Section>

            <Section title="6 · Your rights">
              <p>You may, at any time:</p>
              <List
                items={[
                  "Access, correct, or delete your account data via /account/profile.",
                  "Opt out of marketing email via the unsubscribe link in any message.",
                  "Request a full export of your data by writing to privacy@obsidian.example.com.",
                  "Lodge a complaint with your local data protection authority.",
                ]}
              />
            </Section>

            <Section title="7 · Security">
              <p>
                We hash all passwords with bcrypt, encrypt access tokens with JWT, and
                serve the entire site over HTTPS. No system is perfectly secure, but we
                work to keep ours as close as possible.
              </p>
            </Section>

            <Section title="8 · Changes">
              <p>
                We may revise this policy from time to time. Material changes will be
                announced by email and posted here with a revised date.
              </p>
            </Section>

            <Section title="9 · Contact">
              <p>
                Questions? Write to <span className="font-medium">privacy@obsidian.example.com</span> or
                via our concierge at /contact.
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
