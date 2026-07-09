import { cn } from "@/lib/utils";
import { ORDER_STATUS } from "@/lib/constants";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800 ring-amber-200",
  PAID: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  PROCESSING: "bg-sky-100 text-sky-800 ring-sky-200",
  SHIPPED: "bg-violet-100 text-violet-800 ring-violet-200",
  DELIVERED: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  CANCELLED: "bg-rose-100 text-rose-700 ring-rose-200",
  REFUNDED: "bg-zinc-200 text-zinc-700 ring-zinc-300",
};

const PAYMENT_STYLES: Record<string, string> = {
  UNPAID: "bg-amber-100 text-amber-800 ring-amber-200",
  PENDING: "bg-sky-100 text-sky-800 ring-sky-200",
  PAID: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  FAILED: "bg-rose-100 text-rose-700 ring-rose-200",
  REFUNDED: "bg-zinc-200 text-zinc-700 ring-zinc-300",
};

export function OrderStatusBadge({ status, className }: { status: string; className?: string }) {
  const normalized = (ORDER_STATUS as readonly string[]).includes(status) ? status : "PENDING";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide-luxe ring-1 ring-inset",
        STATUS_STYLES[normalized] ?? STATUS_STYLES.PENDING,
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {normalized}
    </span>
  );
}

export function PaymentStatusBadge({ status, className }: { status: string; className?: string }) {
  const normalized = status in PAYMENT_STYLES ? status : "UNPAID";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide-luxe ring-1 ring-inset",
        PAYMENT_STYLES[normalized] ?? PAYMENT_STYLES.UNPAID,
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {normalized}
    </span>
  );
}
