"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Lock,
  CreditCard,
  Wallet,
  Loader2,
  CheckCircle2,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/constants";
import { cn } from "@/lib/utils";

type CartItemImage = { url: string };
type CartItem = {
  id: string;
  productId: string;
  variantId?: string | null;
  quantity: number;
  unitPrice: number;
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    compareAtPrice?: number | null;
    isActive: boolean;
    stock: number;
    images: CartItemImage[];
    variants?: { id: string; name: string; value: string; priceAdjustment: number }[];
  };
};
type Cart = { id: string; items: CartItem[]; couponCode?: string | null };
type Address = {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state?: string | null;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

const emptyAddress = {
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "Bangladesh",
  isDefault: false,
};

export function CheckoutClient() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [form, setForm] = useState(emptyAddress);
  const [useExisting, setUseExisting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"STRIPE" | "BKASH">("STRIPE");
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cartRes, addrRes] = await Promise.all([
        fetch("/api/cart", { cache: "no-store" }),
        fetch("/api/addresses", { cache: "no-store" }),
      ]);
      if (cartRes.status === 401) {
        router.push("/account/login?next=/checkout");
        return;
      }
      if (cartRes.ok) {
        const json = await cartRes.json();
        setCart(json.data);
      }
      if (addrRes.ok) {
        const json = await addrRes.json();
        // Support both formats: {data: [...]} (mine) and {data: {addresses: [...]}} (Subagent A)
        const list = (json.data?.addresses ?? json.data ?? []) as Address[];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) ?? list[0];
        if (def) {
          setSelectedAddressId(def.id);
          setUseExisting(true);
          setForm({ ...emptyAddress, ...def, line2: def.line2 ?? "", state: def.state ?? "" });
        }
      }
      // Read stashed coupon
      try {
        const stashed = sessionStorage.getItem("obs:coupon");
        if (stashed) setCouponCode(stashed);
      } catch {
        // ignore
      }
    } catch {
      toast.error("Could not load checkout");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  function selectAddress(id: string) {
    setSelectedAddressId(id);
    const found = addresses.find((a) => a.id === id);
    if (found) {
      setForm({ ...emptyAddress, ...found, line2: found.line2 ?? "", state: found.state ?? "" });
      setUseExisting(true);
    }
  }

  function switchToManual() {
    setUseExisting(false);
    setSelectedAddressId("");
    setForm(emptyAddress);
  }

  const items = cart?.items ?? [];
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  // Apply coupon discount locally (re-validated server-side at checkout)
  const [discount, setDiscount] = useState(0);
  useEffect(() => {
    if (!couponCode || subtotal <= 0) {
      setDiscount(0);
      return;
    }
    let cancelled = false;
    fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, subtotal }),
    })
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        if (j.data?.discount) setDiscount(j.data.discount);
        else setDiscount(0);
      })
      .catch(() => setDiscount(0));
    return () => {
      cancelled = true;
    };
  }, [couponCode, subtotal]);

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const tax = Math.round(discountedSubtotal * 0.08 * 100) / 100;
  const shipping = discountedSubtotal >= 150 || discountedSubtotal === 0 ? 0 : 15;
  const total = Math.round((discountedSubtotal + tax + shipping) * 100) / 100;

  async function placeOrder() {
    if (!cart || items.length === 0) {
      toast.error("Your cart is empty");
      return;
    }
    // Validate address
    const required: (keyof typeof form)[] = ["fullName", "phone", "line1", "city", "postalCode", "country"];
    for (const k of required) {
      if (!String(form[k] ?? "").trim()) {
        toast.error(`Please fill in ${String(k)}`);
        return;
      }
    }
    setPlacing(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingAddress: {
            fullName: form.fullName,
            phone: form.phone,
            line1: form.line1,
            line2: form.line2 || undefined,
            city: form.city,
            state: form.state || undefined,
            postalCode: form.postalCode,
            country: form.country,
            isDefault: form.isDefault,
          },
          paymentMethod,
          couponCode: couponCode ?? undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Checkout failed");
        setPlacing(false);
        return;
      }

      const { orderId, orderNumber, payment, demo } = json.data;
      try {
        sessionStorage.removeItem("obs:coupon");
      } catch {
        // ignore
      }

      if (payment?.provider === "STRIPE" && payment.clientSecret) {
        // Real Stripe: would call stripe.confirmCardPayment here.
        // For now (placeholder credentials), redirect to a confirmation page.
        toast.success("Order placed — confirming payment…");
        // We don't have a live card element here; route to demo confirm
        await fetch("/api/payments/demo/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId }),
        });
        router.push(`/account/orders/${orderId}?paid=1`);
        return;
      }
      if (payment?.provider === "BKASH" && payment.bkashURL) {
        toast.success("Redirecting to bKash…");
        window.location.href = payment.bkashURL;
        return;
      }
      // Demo / placeholder
      if (demo || payment?.demo) {
        toast.success(`Order ${orderNumber} placed (demo mode).`);
        await fetch("/api/payments/demo/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId }),
        });
        router.push(`/account/orders/${orderId}?paid=1&demo=1`);
        return;
      }
      // Fallback
      router.push(`/account/orders/${orderId}`);
    } catch (e) {
      toast.error("Network error — please try again");
      setPlacing(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <Skeleton className="h-10 w-40" />
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!cart || items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-20 text-center sm:px-8 sm:py-28">
        <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
          Checkout
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Your cart is empty
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
          Add something beautiful to your bag before checking out.
        </p>
        <Link
          href="/products"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-foreground px-7 py-3 text-[13px] font-semibold uppercase tracking-wide-luxe text-background transition hover:opacity-90"
        >
          Explore the collection
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
            Checkout
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Complete your order
          </h1>
        </div>
        <Link
          href="/cart"
          className="group inline-flex items-center gap-1.5 self-start text-[12px] font-semibold uppercase tracking-wide-luxe text-foreground/70 transition hover:text-foreground sm:self-auto"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          Back to cart
        </Link>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Left: forms */}
        <div className="space-y-6 lg:col-span-2">
          {/* Shipping address */}
          <section className="glass-frost-light rounded-2xl p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-foreground text-[11px] font-bold text-background">
                  1
                </span>
                <h2 className="text-sm font-semibold uppercase tracking-wide-luxe">Shipping address</h2>
              </div>
              {useExisting && addresses.length > 0 && (
                <button
                  type="button"
                  onClick={switchToManual}
                  className="text-[11px] font-medium uppercase tracking-wide-luxe text-[var(--obs-purple)] hover:underline"
                >
                  Use new address
                </button>
              )}
            </div>

            {addresses.length > 0 && useExisting && (
              <div className="mt-5 space-y-2">
                {addresses.map((a) => (
                  <label
                    key={a.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition",
                      selectedAddressId === a.id
                        ? "border-[var(--obs-purple)] bg-[var(--obs-purple)]/5"
                        : "border-black/10 hover:border-black/20",
                    )}
                  >
                    <input
                      type="radio"
                      name="address"
                      value={a.id}
                      checked={selectedAddressId === a.id}
                      onChange={() => selectAddress(a.id)}
                      className="mt-1 accent-[var(--obs-purple)]"
                    />
                    <div className="flex-1 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">{a.fullName}</span>
                        {a.isDefault && (
                          <Badge className="rounded-full bg-[var(--obs-purple)]/10 text-[var(--obs-purple)] hover:bg-[var(--obs-purple)]/10">
                            Default
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-muted-foreground">
                        {a.line1}
                        {a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.postalCode}, {a.country}
                      </p>
                      <p className="mt-0.5 text-muted-foreground">{a.phone}</p>
                    </div>
                  </label>
                ))}
              </div>
            )}

            {(!useExisting || addresses.length === 0) && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Full name" required>
                  <Input
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="h-11"
                    placeholder="Jane Doe"
                  />
                </Field>
                <Field label="Phone" required>
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="h-11"
                    placeholder="+8801XXXXXXXXX"
                  />
                </Field>
                <Field label="Address line 1" required className="sm:col-span-2">
                  <Input
                    value={form.line1}
                    onChange={(e) => setForm({ ...form, line1: e.target.value })}
                    className="h-11"
                    placeholder="House 12, Road 5"
                  />
                </Field>
                <Field label="Address line 2" className="sm:col-span-2">
                  <Input
                    value={form.line2}
                    onChange={(e) => setForm({ ...form, line2: e.target.value })}
                    className="h-11"
                    placeholder="Apt, suite, unit (optional)"
                  />
                </Field>
                <Field label="City" required>
                  <Input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="h-11"
                  />
                </Field>
                <Field label="State / Province">
                  <Input
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="h-11"
                  />
                </Field>
                <Field label="Postal code" required>
                  <Input
                    value={form.postalCode}
                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                    className="h-11"
                  />
                </Field>
                <Field label="Country" required>
                  <Input
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="h-11"
                  />
                </Field>
              </div>
            )}
          </section>

          {/* Payment method */}
          <section className="glass-frost-light rounded-2xl p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-foreground text-[11px] font-bold text-background">
                2
              </span>
              <h2 className="text-sm font-semibold uppercase tracking-wide-luxe">Payment method</h2>
            </div>

            <RadioGroup
              value={paymentMethod}
              onValueChange={(v) => setPaymentMethod(v as "STRIPE" | "BKASH")}
              className="mt-5 grid gap-3 sm:grid-cols-2"
            >
              <PaymentOption
                value="STRIPE"
                title="Card"
                description="Visa, Mastercard, Amex via Stripe"
                icon={<CreditCard className="h-5 w-5" />}
              />
              <PaymentOption
                value="BKASH"
                title="bKash"
                description="Mobile wallet payment"
                icon={<Wallet className="h-5 w-5" />}
              />
            </RadioGroup>

            <div className="mt-4 rounded-xl border border-dashed border-black/10 bg-white/40 p-4 text-xs text-muted-foreground">
              {paymentMethod === "STRIPE" ? (
                <p>
                  You&apos;ll be redirected to a secure Stripe payment confirmation. Stripe is in
                  placeholder mode in this environment, so payment is simulated.
                </p>
              ) : (
                <p>
                  You&apos;ll be redirected to the bKash checkout page to authorize payment.
                  bKash is in placeholder mode in this environment, so the flow is simulated.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Right: order summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="glass-frost-light rounded-2xl p-5 shadow-sm sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
              Order summary
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">{items.length} items</h2>

            <ul className="mt-5 max-h-72 space-y-3 overflow-y-auto pr-1 scrollbar-luxe">
              {items.map((item) => {
                const variant = item.variantId
                  ? item.product.variants?.find((v) => v.id === item.variantId)
                  : null;
                return (
                  <li key={item.id} className="flex gap-3">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-black/5 bg-white">
                      <Image
                        src={item.product.images[0]?.url ?? "/products/headphones.png"}
                        alt={item.product.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                      <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[10px] font-bold text-background">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col">
                      <p className="line-clamp-1 text-xs font-semibold tracking-tight text-foreground">
                        {item.product.name}
                      </p>
                      {variant && (
                        <p className="text-[11px] text-muted-foreground">
                          {variant.name}: {variant.value}
                        </p>
                      )}
                      <span className="mt-auto text-xs font-semibold tabular-nums text-foreground">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>

            <Separator className="my-5" />

            <dl className="space-y-2.5 text-sm">
              <Row label="Subtotal" value={formatPrice(subtotal)} />
              {discount > 0 && (
                <Row
                  label={<span className="text-[var(--obs-purple)]">Discount</span>}
                  value={<span className="text-[var(--obs-purple)]">−{formatPrice(discount)}</span>}
                />
              )}
              <Row label="Tax (8%)" value={formatPrice(tax)} />
              <Row
                label="Shipping"
                value={
                  shipping === 0 ? (
                    <Badge className="rounded-full bg-[var(--obs-purple)]/10 text-[var(--obs-purple)] hover:bg-[var(--obs-purple)]/10">
                      Free
                    </Badge>
                  ) : (
                    formatPrice(shipping)
                  )
                }
              />
            </dl>

            <Separator className="my-5" />

            <div className="flex items-baseline justify-between">
              <span className="text-sm uppercase tracking-wide-luxe text-muted-foreground">Total</span>
              <span className="text-2xl font-semibold tracking-tight">{formatPrice(total)}</span>
            </div>

            <Button
              className="mt-5 h-12 w-full rounded-full bg-foreground text-background hover:opacity-90"
              onClick={placeOrder}
              disabled={placing}
            >
              {placing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Placing order…
                </>
              ) : (
                <>
                  Place order
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>

            <div className="mt-4 space-y-1.5 text-[11px] text-muted-foreground">
              <p className="flex items-center gap-1.5">
                <ShieldCheck className="h-3 w-3 text-[var(--obs-purple)]" /> Secure SSL checkout
              </p>
              <p className="flex items-center gap-1.5">
                <Truck className="h-3 w-3 text-[var(--obs-purple)]" /> Insured, tracked shipping
              </p>
              <p className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3 w-3 text-[var(--obs-purple)]" /> 30-day returns
              </p>
              <p className="flex items-center gap-1.5">
                <Lock className="h-3 w-3 text-[var(--obs-purple)]" /> Payment encrypted end-to-end
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Field({
  label,
  required,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <Label className="text-[11px] font-medium uppercase tracking-wide-luxe text-muted-foreground">
        {label} {required && <span className="text-[var(--obs-pink)]">*</span>}
      </Label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function PaymentOption({
  value,
  title,
  description,
  icon,
}: {
  value: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <Label
      htmlFor={`pm-${value}`}
      className="flex cursor-pointer items-start gap-3 rounded-xl border border-black/10 p-4 transition has-[:checked]:border-[var(--obs-purple)] has-[:checked]:bg-[var(--obs-purple)]/5"
    >
      <RadioGroupItem value={value} id={`pm-${value}`} className="mt-1" />
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[var(--obs-purple)]">{icon}</span>
          <span className="text-sm font-semibold tracking-tight">{title}</span>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
    </Label>
  );
}

function Row({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums text-foreground">{value}</dd>
    </div>
  );
}
