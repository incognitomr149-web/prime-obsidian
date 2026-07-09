import { redirect } from "next/navigation";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { CheckoutClient } from "@/components/storefront/checkout-client";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/account/login?next=/checkout");
  return (
    <StorefrontShell>
      <CheckoutClient />
    </StorefrontShell>
  );
}
