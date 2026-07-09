"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Ticket, Plus, Pencil, Trash2, Loader2, Calendar } from "lucide-react";
import { AdminPageHeader, AdminCard } from "@/components/admin/admin-page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatPrice } from "@/lib/constants";
import type { AdminCouponRow } from "@/app/admin/coupons/page";
import { cn } from "@/lib/utils";

type FormState = {
  code: string;
  description: string;
  type: "PERCENT" | "FIXED";
  value: string;
  minOrder: string;
  maxDiscount: string;
  usageLimit: string;
  isActive: boolean;
  startsAt: string;
  expiresAt: string;
};

function emptyForm(): FormState {
  return {
    code: "",
    description: "",
    type: "PERCENT",
    value: "",
    minOrder: "0",
    maxDiscount: "",
    usageLimit: "",
    isActive: true,
    startsAt: new Date().toISOString().slice(0, 10),
    expiresAt: "",
  };
}

function toDateInput(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toISOString().slice(0, 10);
}

export function CouponsManager({ rows }: { rows: AdminCouponRow[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminCouponRow | null>(null);
  const [deleting, setDeleting] = useState<AdminCouponRow | null>(null);

  return (
    <div>
      <AdminPageHeader
        title="Coupons"
        description={`${rows.filter((r) => r.isActive).length} active · ${rows.length} total`}
        icon={Ticket}
        actions={
          <Button onClick={() => setCreating(true)} className="bg-gradient-to-r from-[var(--obs-purple)] to-[var(--obs-pink)] text-white hover:opacity-90">
            <Plus className="mr-1.5 h-4 w-4" /> New coupon
          </Button>
        }
      />

      <AdminCard>
        <div className="overflow-x-auto scrollbar-luxe">
          <table className="w-full min-w-[920px] text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-[10px] uppercase tracking-wide-luxe text-white/45">
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 text-right font-semibold">Value</th>
                <th className="px-4 py-3 text-right font-semibold">Min order</th>
                <th className="px-4 py-3 text-right font-semibold">Usage</th>
                <th className="px-4 py-3 font-semibold">Window</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-white/40">No coupons yet — create your first one.</td></tr>
              ) : (
                rows.map((c) => {
                  const expired = c.expiresAt && new Date(c.expiresAt) < new Date();
                  return (
                    <tr key={c.id} className="border-b border-white/5 transition-colors hover:bg-white/5">
                      <td className="px-4 py-3">
                        <p className="font-mono font-semibold tracking-wide text-white">{c.code}</p>
                        {c.description ? <p className="text-[11px] text-white/40">{c.description}</p> : null}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={c.type === "PERCENT" ? "purple" : "gold"}>{c.type}</StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-white">
                        {c.type === "PERCENT" ? `${c.value}%` : formatPrice(c.value)}
                      </td>
                      <td className="px-4 py-3 text-right text-white/65">{formatPrice(c.minOrder)}</td>
                      <td className="px-4 py-3 text-right text-white/65">
                        {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}
                      </td>
                      <td className="px-4 py-3 text-white/55">
                        <div className="flex items-center gap-1.5 text-xs">
                          <Calendar className="h-3 w-3 text-white/35" />
                          <span>{new Date(c.startsAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                          <span className="text-white/30">→</span>
                          {c.expiresAt ? (
                            <span className={cn(expired && "text-[var(--obs-pink)]")}>{new Date(c.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                          ) : (
                            <span className="text-white/35">∞</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {expired ? <StatusBadge tone="slate" dot>Expired</StatusBadge> : c.isActive ? <StatusBadge tone="emerald" dot>Active</StatusBadge> : <StatusBadge tone="amber" dot>Paused</StatusBadge>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-white/55 hover:bg-white/5 hover:text-white" onClick={() => setEditing(c)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-white/55 hover:bg-[var(--obs-pink)]/10 hover:text-[var(--obs-pink)]" onClick={() => setDeleting(c)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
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

      <CouponDialog
        open={creating}
        onOpenChange={setCreating}
        mode="create"
        initial={null}
        onDone={() => { setCreating(false); toast.success("Coupon created"); router.refresh(); }}
      />
      <CouponDialog
        open={!!editing}
        onOpenChange={(o) => { if (!o) setEditing(null); }}
        mode="edit"
        initial={editing}
        onDone={() => { setEditing(null); toast.success("Coupon updated"); router.refresh(); }}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }}>
        <AlertDialogContent className="border-white/10 bg-[#140d2e] text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete coupon “{deleting?.code}”?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/55">
              The coupon will be permanently removed. Past orders that used it keep their discount.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/10 bg-transparent text-white/70 hover:bg-white/5 hover:text-white">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[var(--obs-pink)] text-white hover:bg-[var(--obs-pink)]/90"
              onClick={async (e) => {
                e.preventDefault();
                if (!deleting) return;
                try {
                  const res = await fetch(`/api/admin/coupons/${deleting.id}`, { method: "DELETE" });
                  const json = await res.json();
                  if (!json.success) throw new Error(json.error || "Delete failed");
                  toast.success("Coupon deleted");
                  setDeleting(null);
                  router.refresh();
                } catch (err: any) {
                  toast.error(err.message || "Could not delete");
                }
              }}
            >
              Delete coupon
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CouponDialog({
  open,
  onOpenChange,
  mode,
  initial,
  onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  mode: "create" | "edit";
  initial: AdminCouponRow | null;
  onDone: () => void;
}) {
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (mode === "edit" && initial) {
      setForm({
        code: initial.code,
        description: initial.description ?? "",
        type: initial.type as "PERCENT" | "FIXED",
        value: String(initial.value),
        minOrder: String(initial.minOrder),
        maxDiscount: initial.maxDiscount ? String(initial.maxDiscount) : "",
        usageLimit: initial.usageLimit ? String(initial.usageLimit) : "",
        isActive: initial.isActive,
        startsAt: toDateInput(initial.startsAt),
        expiresAt: toDateInput(initial.expiresAt),
      });
    } else {
      setForm(emptyForm());
    }
  }, [open, mode, initial]);

  const update = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.code.trim()) {
      setError("Coupon code is required.");
      return;
    }
    const value = parseFloat(form.value);
    if (isNaN(value) || value <= 0) {
      setError("Value must be a positive number.");
      return;
    }
    if (form.type === "PERCENT" && value > 100) {
      setError("Percent value cannot exceed 100.");
      return;
    }
    setSaving(true);
    try {
      const payload: any = {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim() || undefined,
        type: form.type,
        value,
        minOrder: parseFloat(form.minOrder) || 0,
        maxDiscount: form.maxDiscount ? parseFloat(form.maxDiscount) : undefined,
        usageLimit: form.usageLimit ? parseInt(form.usageLimit, 10) : undefined,
        isActive: form.isActive,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : undefined,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : undefined,
      };
      const url = mode === "create" ? "/api/admin/coupons" : `/api/admin/coupons/${initial?.id}`;
      const method = mode === "create" ? "POST" : "PATCH";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const json = await res.json();
      if (!json.success) {
        const err = json.details?.formErrors?.join(", ") || json.error || "Save failed";
        throw new Error(err);
      }
      onDone();
    } catch (err: any) {
      setError(err.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-white/10 bg-[#140d2e] text-white">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "New coupon" : `Edit · ${initial?.code}`}</DialogTitle>
          <DialogDescription className="text-white/50">
            {mode === "create" ? "Issue a discount code for the house." : "Adjust this coupon's terms and schedule."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Code *</Label>
              <Input
                value={form.code}
                onChange={(e) => update({ code: e.target.value.toUpperCase() })}
                className="font-mono border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
                placeholder="WELCOME10"
                disabled={mode === "edit"}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Type</Label>
              <Select value={form.type} onValueChange={(v) => update({ type: v as "PERCENT" | "FIXED" })}>
                <SelectTrigger className="border-white/10 bg-white/5 text-white"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENT">Percent off</SelectItem>
                  <SelectItem value="FIXED">Fixed amount off</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Value * {form.type === "PERCENT" ? "(%)" : "($)"}</Label>
              <Input
                type="number" step="0.01" min="0"
                value={form.value}
                onChange={(e) => update({ value: e.target.value })}
                className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
                placeholder={form.type === "PERCENT" ? "10" : "50"}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Min order ($)</Label>
              <Input
                type="number" step="0.01" min="0"
                value={form.minOrder}
                onChange={(e) => update({ minOrder: e.target.value })}
                className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
                placeholder="100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Max discount ($) — optional</Label>
              <Input
                type="number" step="0.01" min="0"
                value={form.maxDiscount}
                onChange={(e) => update({ maxDiscount: e.target.value })}
                className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
                placeholder="50"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Usage limit — optional</Label>
              <Input
                type="number" min="1"
                value={form.usageLimit}
                onChange={(e) => update({ usageLimit: e.target.value })}
                className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
                placeholder="100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Starts</Label>
              <Input type="date" value={form.startsAt} onChange={(e) => update({ startsAt: e.target.value })} className="border-white/10 bg-white/5 text-white focus-visible:border-[var(--obs-purple)]/60" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Expires — optional</Label>
              <Input type="date" value={form.expiresAt} onChange={(e) => update({ expiresAt: e.target.value })} className="border-white/10 bg-white/5 text-white focus-visible:border-[var(--obs-purple)]/60" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Description — optional</Label>
            <Textarea
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
              rows={2}
              className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
              placeholder="Welcome gift for first-time customers."
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3">
            <Switch checked={form.isActive} onCheckedChange={(v) => update({ isActive: v })} />
            <span>
              <span className="block text-sm font-medium text-white">Active</span>
              <span className="block text-[11px] text-white/40">Pause to disable redemptions without deleting.</span>
            </span>
          </label>

          {error ? (
            <p className="rounded-lg border border-[var(--obs-pink)]/30 bg-[var(--obs-pink)]/10 px-3 py-2 text-sm text-[#ff9bb0]">{error}</p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="ghost" className="text-white/55 hover:bg-white/5 hover:text-white" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving} className="bg-gradient-to-r from-[var(--obs-purple)] to-[var(--obs-pink)] text-white hover:opacity-90">
              {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
              {mode === "create" ? "Create coupon" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
