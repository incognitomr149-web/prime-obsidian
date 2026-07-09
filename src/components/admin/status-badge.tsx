import { cn } from "@/lib/utils";

type Tone = "purple" | "pink" | "gold" | "emerald" | "slate" | "rose" | "amber" | "sky";

const TONES: Record<Tone, string> = {
  purple: "bg-[var(--obs-purple)]/15 text-[#c9a8ff] ring-[var(--obs-purple)]/30",
  pink: "bg-[var(--obs-pink)]/15 text-[#ff9bb0] ring-[var(--obs-pink)]/30",
  gold: "bg-[var(--obs-gold)]/15 text-[#e8c87a] ring-[var(--obs-gold)]/30",
  emerald: "bg-emerald-400/15 text-emerald-300 ring-emerald-400/30",
  slate: "bg-white/10 text-white/70 ring-white/15",
  rose: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
  amber: "bg-amber-400/15 text-amber-200 ring-amber-400/30",
  sky: "bg-sky-400/15 text-sky-200 ring-sky-400/30",
};

export function StatusBadge({
  tone = "slate",
  children,
  className,
  dot = false,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide-luxe ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

const ORDER_TONES: Record<string, Tone> = {
  PENDING: "amber",
  PAID: "emerald",
  PROCESSING: "sky",
  SHIPPED: "purple",
  DELIVERED: "emerald",
  CANCELLED: "rose",
  REFUNDED: "slate",
};

const PAY_TONES: Record<string, Tone> = {
  UNPAID: "rose",
  PENDING: "amber",
  PAID: "emerald",
  FAILED: "rose",
  REFUNDED: "slate",
};

export function OrderStatusBadge({ status }: { status: string }) {
  return (
    <StatusBadge tone={ORDER_TONES[status] ?? "slate"} dot>
      {status}
    </StatusBadge>
  );
}

export function PaymentStatusBadge({ status }: { status: string }) {
  return (
    <StatusBadge tone={PAY_TONES[status] ?? "slate"} dot>
      {status}
    </StatusBadge>
  );
}
