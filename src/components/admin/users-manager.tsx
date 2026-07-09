"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Users, Search, Loader2, ShieldCheck, User } from "lucide-react";
import { AdminPageHeader, AdminCard } from "@/components/admin/admin-page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formatPrice } from "@/lib/constants";
import type { AdminUserRow } from "@/app/admin/users/page";
import { cn } from "@/lib/utils";

export function UsersManager({
  rows,
  currentAdminId,
}: {
  rows: AdminUserRow[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "ADMIN" | "CUSTOMER">("all");
  const [updating, setUpdating] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !`${r.name ?? ""} ${r.email}`.toLowerCase().includes(q)) return false;
      if (roleFilter !== "all" && r.role !== roleFilter) return false;
      return true;
    });
  }, [rows, query, roleFilter]);

  const toggleRole = async (id: string, currentRole: string) => {
    const newRole = currentRole === "ADMIN" ? "CUSTOMER" : "ADMIN";
    setUpdating(id);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || "Update failed");
      toast.success(`Role set to ${newRole}`);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Could not update role");
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Customers"
        description={`${rows.filter((r) => r.role === "ADMIN").length} admin · ${rows.filter((r) => r.role === "CUSTOMER").length} customers`}
        icon={Users}
      />

      <AdminCard className="mb-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email…"
              className="border-white/10 bg-white/5 pl-9 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
            />
          </div>
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1">
            {(["all", "CUSTOMER", "ADMIN"] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  roleFilter === r ? "bg-white/10 text-white" : "text-white/50 hover:text-white",
                )}
              >
                {r === "all" ? "All" : r === "ADMIN" ? "Admins" : "Customers"}
              </button>
            ))}
          </div>
        </div>
      </AdminCard>

      <AdminCard>
        <div className="overflow-x-auto scrollbar-luxe">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-[10px] uppercase tracking-wide-luxe text-white/45">
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-4 py-3 font-semibold">Verified</th>
                <th className="px-4 py-3 text-right font-semibold">Orders</th>
                <th className="px-4 py-3 text-right font-semibold">Total spent</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 text-right font-semibold">Toggle admin</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-white/40">No users match your filters.</td></tr>
              ) : (
                filtered.map((u) => {
                  const isAdmin = u.role === "ADMIN";
                  const isSelf = u.id === currentAdminId;
                  return (
                    <tr key={u.id} className="border-b border-white/5 transition-colors hover:bg-white/5">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-semibold text-white",
                            isAdmin ? "bg-gradient-to-br from-[var(--obs-gold)] to-[var(--obs-pink)]" : "bg-gradient-to-br from-[var(--obs-blue)] to-[var(--obs-purple)]",
                          )}>
                            {(u.name ?? u.email).charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-white">{u.name ?? "Unnamed"}</p>
                            <p className="truncate text-[11px] text-white/40">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-white/65">
                        {new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </td>
                      <td className="px-4 py-3">
                        {u.emailVerified ? <StatusBadge tone="emerald" dot>Verified</StatusBadge> : <StatusBadge tone="amber" dot>Pending</StatusBadge>}
                      </td>
                      <td className="px-4 py-3 text-right text-white/75">{u.ordersCount}</td>
                      <td className="px-4 py-3 text-right font-medium text-white">{formatPrice(u.totalSpent)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={isAdmin ? "gold" : "slate"}>
                          {isAdmin ? (<><ShieldCheck className="mr-1 inline h-3 w-3" />Admin</>) : (<><User className="mr-1 inline h-3 w-3" />Customer</>)}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {isSelf ? (
                            <span className="text-[11px] text-white/35">You</span>
                          ) : (
                            <>
                              <Switch
                                checked={isAdmin}
                                disabled={updating === u.id}
                                onCheckedChange={() => toggleRole(u.id, u.role)}
                              />
                              {updating === u.id ? <Loader2 className="h-3.5 w-3.5 animate-spin text-white/40" /> : null}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </div>
  );
}
