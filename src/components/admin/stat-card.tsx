import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";

type Accent = "blue" | "purple" | "pink" | "gold" | "emerald";

const ACCENT_RING: Record<Accent, string> = {
  blue: "from-[var(--obs-blue)]/30 to-[var(--obs-blue)]/0 text-[#9db6ff]",
  purple: "from-[var(--obs-purple)]/30 to-[var(--obs-purple)]/0 text-[#c9a8ff]",
  pink: "from-[var(--obs-pink)]/30 to-[var(--obs-pink)]/0 text-[#ff9bb0]",
  gold: "from-[var(--obs-gold)]/30 to-[var(--obs-gold)]/0 text-[#e8c87a]",
  emerald: "from-emerald-400/25 to-emerald-400/0 text-emerald-300",
};

const DELTA_UP = "text-emerald-300";
const DELTA_DOWN = "text-[var(--obs-pink)]";

export function StatCard({
  label,
  value,
  delta,
  icon: Icon,
  accent = "purple",
  hint,
}: {
  label: string;
  value: string;
  delta?: number | null;
  icon: LucideIcon;
  accent?: Accent;
  hint?: string;
}) {
  const deltaUp = typeof delta === "number" && delta >= 0;
  return (
    <Card className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-5 text-white backdrop-blur-md">
      <div
        className={cn(
          "pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gradient-to-br blur-2xl",
          ACCENT_RING[accent],
        )}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-luxe text-white/45">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
          {typeof delta === "number" ? (
            <p className={cn("mt-1 text-xs font-medium", deltaUp ? DELTA_UP : DELTA_DOWN)}>
              {deltaUp ? "▲" : "▼"} {Math.abs(delta).toFixed(1)}%
              <span className="ml-1 text-white/35">vs prev</span>
            </p>
          ) : hint ? (
            <p className="mt-1 text-xs text-white/40">{hint}</p>
          ) : null}
        </div>
        <div className={cn("grid h-10 w-10 place-items-center rounded-xl bg-white/5 ring-1 ring-white/10", ACCENT_RING[accent].split(" ").pop())}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
}
