import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { CartClient } from "@/components/storefront/cart-client";

export const metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <StorefrontShell>
      <CartClient />
    </StorefrontShell>
  );
}
