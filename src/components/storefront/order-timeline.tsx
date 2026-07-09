"use client";

import { CheckCircle2, Circle, Clock, Package, Truck, Home } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Visual status lifecycle for an order: PENDING → PAID → PROCESSING →
 * SHIPPED → DELIVERED. (CANCELLED/REFUNDED renders as a single failed state.)
 */
const STEPS = [
  { key: "PENDING", label: "Order placed", icon: Clock },
  { key: "PAID", label: "Payment received", icon: CheckCircle2 },
  { key: "PROCESSING", label: "Processing", icon: Package },
  { key: "SHIPPED", label: "Shipped", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: Home },
] as const;

const ORDER: Record<string, number> = {
  PENDING: 0,
  PAID: 1,
  PROCESSING: 2,
  SHIPPED: 3,
  DELIVERED: 4,
};

export function OrderTimeline({ status }: { status: string }) {
  // CANCELLED / REFUNDED: render failure state
  if (status === "CANCELLED" || status === "REFUNDED") {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-[var(--obs-pink)]/30 bg-[var(--obs-pink)]/5 p-4">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--obs-pink)] text-white">
          <CheckCircle2 className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-[var(--obs-pink)]">
            {status === "CANCELLED" ? "Order cancelled" : "Order refunded"}
          </p>
          <p className="text-xs text-muted-foreground">
            {status === "CANCELLED"
              ? "This order has been cancelled. Contact concierge for assistance."
              : "A refund has been issued to your original payment method."}
          </p>
        </div>
      </div>
    );
  }

  const currentIndex = ORDER[status] ?? 0;

  return (
    <div>
      <div className="flex items-center justify-between">
        {STEPS.map((step, i) => {
          const Icon = step.icon;
          const done = i <= currentIndex;
          const active = i === currentIndex;
          return (
            <div key={step.key} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-2">
                <span
                  className={cn(
                    "grid h-9 w-9 place-items-center rounded-full border transition-all",
                    done
                      ? "border-[var(--obs-purple)] bg-[var(--obs-purple)] text-white"
                      : "border-black/10 bg-white text-muted-foreground",
                    active && "ring-4 ring-[var(--obs-purple)]/15",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span
                  className={cn(
                    "text-center text-[10px] font-medium uppercase tracking-wide-luxe sm:text-[11px]",
                    done ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {step.label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className="mx-2 h-px flex-1 bg-black/10 sm:mx-3">
                  <div
                    className={cn(
                      "h-full transition-all",
                      i < currentIndex ? "w-full bg-[var(--obs-purple)]" : "w-0",
                    )}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
