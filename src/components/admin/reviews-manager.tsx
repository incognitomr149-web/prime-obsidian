"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Star, Check, X, Loader2, Search } from "lucide-react";
import { AdminPageHeader, AdminCard } from "@/components/admin/admin-page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { AdminReviewRow } from "@/app/admin/reviews/page";

export function ReviewsManager({ rows }: { rows: AdminReviewRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "approved">("pending");
  const [busy, setBusy] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !`${r.title} ${r.comment} ${r.product.name} ${r.user.email}`.toLowerCase().includes(q)) return false;
      if (filter === "pending" && r.isApproved) return false;
      if (filter === "approved" && !r.isApproved) return false;
      return true;
    });
  }, [rows, query, filter]);

  const pendingCount = rows.filter((r) => !r.isApproved).length;

  const setApproval = async (id: string, isApproved: boolean) => {
    setBusy(id);
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isApproved }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || "Update failed");
      toast.success(isApproved ? "Review approved & published" : "Review rejected");
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Could not update review");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Reviews"
        description={`${pendingCount} pending · ${rows.length} total`}
        icon={Star}
      />

      <AdminCard className="mb-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reviews, products or authors…"
              className="border-white/10 bg-white/5 pl-9 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
            />
          </div>
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1">
            {(["pending", "approved", "all"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                  filter === f ? "bg-white/10 text-white" : "text-white/50 hover:text-white",
                )}
              >
                {f === "pending" ? `Pending (${pendingCount})` : f}
              </button>
            ))}
          </div>
        </div>
      </AdminCard>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <AdminCard className="p-12 text-center text-white/40">
            {filter === "pending" ? "No reviews awaiting moderation. You're all caught up." : "No reviews match your filters."}
          </AdminCard>
        ) : (
          filtered.map((r) => (
            <AdminCard key={r.id} className="p-5">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="flex flex-1 items-start gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--obs-blue)] to-[var(--obs-purple)] text-xs font-semibold text-white">
                    {(r.user.name ?? r.user.email).charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={cn("h-3.5 w-3.5", n <= r.rating ? "fill-[var(--obs-gold)] text-[var(--obs-gold)]" : "text-white/15")}
                          />
                        ))}
                      </div>
                      <p className="text-sm font-medium text-white">{r.title}</p>
                      {r.isApproved ? <StatusBadge tone="emerald" dot>Published</StatusBadge> : <StatusBadge tone="amber" dot>Pending</StatusBadge>}
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/70">{r.comment}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/40">
                      <span>by <span className="text-white/60">{r.user.name ?? r.user.email}</span></span>
                      <span>·</span>
                      <span>on <span className="text-white/60">{r.product.name}</span></span>
                      <span>·</span>
                      <span>{new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
                  <Button
                    size="sm"
                    disabled={busy === r.id || r.isApproved}
                    onClick={() => setApproval(r.id, true)}
                    className="bg-emerald-500/90 text-white hover:bg-emerald-500"
                  >
                    {busy === r.id ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Check className="mr-1.5 h-3.5 w-3.5" />}
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy === r.id || !r.isApproved}
                    onClick={() => setApproval(r.id, false)}
                    className="border-white/10 bg-transparent text-white/55 hover:bg-[var(--obs-pink)]/10 hover:text-[var(--obs-pink)]"
                  >
                    <X className="mr-1.5 h-3.5 w-3.5" />
                    Reject
                  </Button>
                </div>
              </div>
            </AdminCard>
          ))
        )}
      </div>
    </div>
  );
}
