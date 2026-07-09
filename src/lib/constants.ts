export const ROLES = {
  CUSTOMER: "CUSTOMER",
  ADMIN: "ADMIN",
} as const;

export const ORDER_STATUS = [
  "PENDING",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
] as const;

export const PAYMENT_STATUS = ["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED"] as const;

export const PAYMENT_PROVIDERS = ["STRIPE", "BKASH"] as const;

export const COUPON_TYPES = ["PERCENT", "FIXED"] as const;

export const CURRENCY = {
  code: "USD",
  symbol: "$",
};

export function formatPrice(amount: number, currency = CURRENCY.code): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatPriceCompact(amount: number): string {
  if (amount >= 1000) {
    return `$${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`;
  }
  return `$${amount.toFixed(0)}`;
}

export const NAV_LINKS = [
  { href: "/products", label: "Collection" },
  { href: "/products?filter=featured", label: "Signature" },
  { href: "/products?filter=limited", label: "Limited" },
  { href: "/about", label: "Atelier" },
  { href: "/contact", label: "Concierge" },
];
