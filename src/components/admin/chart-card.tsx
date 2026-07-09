import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export function ChartCard({
  title,
  subtitle,
  children,
  className,
  action,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className={cn("rounded-2xl border border-white/10 bg-white/5 p-5 text-white backdrop-blur-md", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-luxe text-white/45">{title}</p>
          {subtitle ? <p className="mt-0.5 text-xs text-white/55">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

// Shared dark tooltip used across all charts.
export const CHART_COLORS = {
  blue: "#4776e6",
  purple: "#8e54e9",
  pink: "#ff5370",
  gold: "#e8c87a",
  emerald: "#34d399",
  slate: "#6b7280",
};

export function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-white/15 bg-[#0b0717]/95 px-3 py-2 text-xs shadow-luxe backdrop-blur-md">
      {label ? <p className="mb-1 font-medium text-white/90">{label}</p> : null}
      <div className="space-y-0.5">
        {payload.map((p: any, i: number) => (
          <div key={i} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill }} />
            <span className="text-white/55">{p.name}:</span>
            <span className="font-semibold text-white">
              {typeof p.value === "number" ? p.value.toLocaleString() : p.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
