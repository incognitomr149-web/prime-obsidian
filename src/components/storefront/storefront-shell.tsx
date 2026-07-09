import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";

/**
 * Server-side shell for all storefront pages. Renders the scroll-aware
 * header (with live cart count) and the footer, and pushes the footer to
 * the bottom via min-h-screen flex. Use around any storefront page.
 */
export async function StorefrontShell({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  let cartCount = 0;
  if (user) {
    const cart = await db.cart.findUnique({
      where: { userId: user.id },
      include: { items: true },
    });
    cartCount = cart?.items.reduce((n, i) => n + i.quantity, 0) ?? 0;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader cartCount={cartCount} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
