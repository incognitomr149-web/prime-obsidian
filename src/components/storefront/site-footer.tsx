import Link from "next/link";
import { Twitter, Instagram, Github, Send } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-black/5 bg-[var(--obs-deep)] text-white/70">
      {/* Newsletter band */}
      <div className="border-b border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-luxe text-[var(--obs-gold)]">
              The Atelier Letter
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white">
              Early access to limited drops.
            </h3>
            <p className="mt-1 text-sm text-white/55">
              Considered notes on craft, materials and new arrivals. No noise.
            </p>
          </div>
          <form className="flex w-full max-w-md items-center gap-2">
            <input
              type="email"
              required
              placeholder="your@email.com"
              className="h-12 flex-1 rounded-full border border-white/15 bg-white/5 px-5 text-sm text-white placeholder:text-white/40 outline-none transition focus:border-white/40 focus:bg-white/10"
            />
            <button
              type="submit"
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--obs-blue)] via-[var(--obs-purple)] to-[var(--obs-pink)] text-white transition hover:opacity-90"
              aria-label="Subscribe"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Main */}
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-5 py-14 sm:px-8 md:grid-cols-5">
        <div className="col-span-2">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-white/10 ring-1 ring-white/20">
              <span className="block h-3 w-3 rotate-45 bg-gradient-to-br from-white via-[#d8b6ff] to-[#ffb3c0]" />
            </span>
            <span className="text-[15px] font-semibold tracking-luxe text-white">OBSIDIAN</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/55">
            Reference-grade technology accessories, crafted in titanium, carbon and leather.
            Considered to the last detail.
          </p>
          <div className="mt-5 flex items-center gap-2">
            <SocialLink href="#" label="Twitter"><Twitter className="h-4 w-4" /></SocialLink>
            <SocialLink href="#" label="Instagram"><Instagram className="h-4 w-4" /></SocialLink>
            <SocialLink href="#" label="GitHub"><Github className="h-4 w-4" /></SocialLink>
          </div>
        </div>

        <FooterCol
          title="Shop"
          links={[
            { href: "/products", label: "All Products" },
            { href: "/products?filter=featured", label: "Signature" },
            { href: "/products?filter=limited", label: "Limited Editions" },
            { href: "/products?category=audio", label: "Audio" },
          ]}
        />
        <FooterCol
          title="House"
          links={[
            { href: "/about", label: "Atelier" },
            { href: "/about", label: "Craft & Materials" },
            { href: "/contact", label: "Concierge" },
            { href: "/account/orders", label: "Order Status" },
          ]}
        />
        <FooterCol
          title="Support"
          links={[
            { href: "/contact", label: "Shipping & Returns" },
            { href: "/contact", label: "Warranty" },
            { href: "/contact", label: "FAQ" },
            { href: "/admin", label: "Admin" },
          ]}
        />
      </div>

      {/* Legal row — matches screenshot: Privacy · Terms · Press + social */}
      <div className="border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-white/45 sm:flex-row sm:px-8">
          <p>© {new Date().getFullYear()} OBSIDIAN Atelier. All rights reserved.</p>
          <nav className="flex items-center gap-6">
            <Link href="/privacy" className="transition hover:text-white">Privacy</Link>
            <Link href="/terms" className="transition hover:text-white">Terms</Link>
            <Link href="/press" className="transition hover:text-white">Press</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-luxe text-white/40">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map((l) => (
          <li key={l.label}>
            <Link
              href={l.href}
              className="text-sm text-white/60 transition hover:text-white"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SocialLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      aria-label={label}
      className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-white/60 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
    >
      {children}
    </a>
  );
}
