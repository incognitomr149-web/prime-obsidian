"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Package,
  Plus,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Star,
  X,
} from "lucide-react";
import { AdminPageHeader, AdminCard } from "@/components/admin/admin-page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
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
import type { AdminProductRow, AdminCategoryOption } from "@/app/admin/products/page";
import { cn } from "@/lib/utils";

type FormState = {
  name: string; slug: string; sku: string; description: string;
  features: string; specs: string; price: string; compareAtPrice: string;
  stock: string; lowStockThreshold: string; categoryId: string;
  images: string[]; variants: { id?: string; name: string; value: string; priceAdjustment: string; stock: string }[];
  isActive: boolean; isFeatured: boolean; isLimited: boolean;
};

function emptyForm(categoryId: string): FormState {
  return {
    name: "", slug: "", sku: "", description: "",
    features: "", specs: "", price: "", compareAtPrice: "",
    stock: "0", lowStockThreshold: "5", categoryId,
    images: [], variants: [],
    isActive: true, isFeatured: false, isLimited: false,
  };
}

function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);
}

export function ProductsManager({
  rows,
  categories,
}: {
  rows: AdminProductRow[];
  categories: AdminCategoryOption[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [editing, setEditing] = useState<AdminProductRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<AdminProductRow | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !`${r.name} ${r.sku} ${r.slug}`.toLowerCase().includes(q)) return false;
      if (categoryFilter !== "all" && r.category.id !== categoryFilter) return false;
      if (statusFilter === "active" && !r.isActive) return false;
      if (statusFilter === "inactive" && r.isActive) return false;
      if (statusFilter === "lowstock" && r.stock > r.lowStockThreshold) return false;
      if (statusFilter === "featured" && !r.isFeatured) return false;
      if (statusFilter === "limited" && !r.isLimited) return false;
      return true;
    });
  }, [rows, query, categoryFilter, statusFilter]);

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description={`${rows.length} item${rows.length === 1 ? "" : "s"} in the catalogue`}
        icon={Package}
        actions={
          <Button
            onClick={() => setCreating(true)}
            className="bg-gradient-to-r from-[var(--obs-purple)] to-[var(--obs-pink)] text-white hover:opacity-90"
          >
            <Plus className="mr-1.5 h-4 w-4" /> New product
          </Button>
        }
      />

      <AdminCard className="mb-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, SKU or slug…"
              className="border-white/10 bg-white/5 pl-9 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
            />
          </div>
          <div className="flex items-center gap-2">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-44 border-white/10 bg-white/5 text-white">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40 border-white/10 bg-white/5 text-white">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="lowstock">Low stock</SelectItem>
                <SelectItem value="featured">Featured</SelectItem>
                <SelectItem value="limited">Limited</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </AdminCard>

      <AdminCard>
        <div className="overflow-x-auto scrollbar-luxe">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-[10px] uppercase tracking-wide-luxe text-white/45">
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">SKU</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 text-right font-semibold">Price</th>
                <th className="px-4 py-3 text-right font-semibold">Stock</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-white/40">
                    No products match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const low = p.stock <= p.lowStockThreshold;
                  return (
                    <tr key={p.id} className="border-b border-white/5 transition-colors hover:bg-white/5">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/5 ring-1 ring-white/10">
                            {p.images[0]?.url ? (
                              
                              <img src={p.images[0].url} alt={p.name} className="h-full w-full object-cover" />
                            ) : (
                              <Package className="h-4 w-4 text-white/30" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-white">{p.name}</p>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              {p.isFeatured && <StatusBadge tone="purple">Featured</StatusBadge>}
                              {p.isLimited && <StatusBadge tone="gold">Limited</StatusBadge>}
                              {p.rating > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] text-white/45">
                                  <Star className="h-3 w-3 fill-[var(--obs-gold)] text-[var(--obs-gold)]" /> {p.rating.toFixed(1)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-white/55">{p.sku}</td>
                      <td className="px-4 py-3 text-white/70">{p.category.name}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-medium text-white">{formatPrice(p.price)}</span>
                        {p.compareAtPrice ? (
                          <span className="ml-1 text-xs text-white/35 line-through">{formatPrice(p.compareAtPrice)}</span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={cn("font-medium", p.stock === 0 ? "text-[var(--obs-pink)]" : low ? "text-[var(--obs-gold)]" : "text-white/80")}>
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={p.isActive ? "emerald" : "slate"} dot>
                          {p.isActive ? "Active" : "Hidden"}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-white/55 hover:bg-white/5 hover:text-white" onClick={() => setEditing(p)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-white/55 hover:bg-[var(--obs-pink)]/10 hover:text-[var(--obs-pink)]" onClick={() => setDeleting(p)}>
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

      <ProductDialog
        open={creating}
        onOpenChange={setCreating}
        mode="create"
        categories={categories}
        initial={null}
        onSubmit={async (payload) => {
          const res = await fetch("/api/admin/products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const json = await res.json();
          if (!json.success) throw new Error(json.error || "Create failed");
          return json.data;
        }}
        onDone={() => {
          setCreating(false);
          toast.success("Product created");
          router.refresh();
        }}
      />

      <ProductDialog
        open={!!editing}
        onOpenChange={(o) => { if (!o) setEditing(null); }}
        mode="edit"
        categories={categories}
        initial={editing}
        onSubmit={async (payload) => {
          if (!editing) return;
          const res = await fetch(`/api/admin/products/${editing.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const json = await res.json();
          if (!json.success) throw new Error(json.error || "Update failed");
          return json.data;
        }}
        onDone={() => {
          setEditing(null);
          toast.success("Product updated");
          router.refresh();
        }}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }}>
        <AlertDialogContent className="border-white/10 bg-[#140d2e] text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/55">
              This permanently removes the product, its images and variants. Reviews and historical order items are preserved.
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
                  const res = await fetch(`/api/admin/products/${deleting.id}`, { method: "DELETE" });
                  const json = await res.json();
                  if (!json.success) throw new Error(json.error || "Delete failed");
                  toast.success("Product deleted");
                  setDeleting(null);
                  router.refresh();
                } catch (err: any) {
                  toast.error(err.message || "Could not delete");
                }
              }}
            >
              Delete product
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ProductDialog({
  open,
  onOpenChange,
  mode,
  categories,
  initial,
  onSubmit,
  onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  mode: "create" | "edit";
  categories: AdminCategoryOption[];
  initial: AdminProductRow | null;
  onSubmit: (payload: any) => Promise<any>;
  onDone: () => void;
}) {
  const [form, setForm] = useState<FormState>(() => emptyForm(categories[0]?.id ?? ""));
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // When opening, hydrate form from `initial`.
  useEffect(() => {
    if (!open) return;
    setError(null);
    setSlugTouched(mode === "edit");
    if (mode === "edit" && initial) {
      // Fetch full product (features/specs/variants) for editing.
      let cancelled = false;
      (async () => {
        try {
          const res = await fetch(`/api/admin/products/${initial.id}`);
          const json = await res.json();
          if (cancelled) return;
          if (!json.success) return;
          const p = json.data;
          const features = Array.isArray(p.features) ? p.features : [];
          const specs = p.specs && typeof p.specs === "object" ? p.specs : {};
          setForm({
            name: p.name ?? "",
            slug: p.slug ?? "",
            sku: p.sku ?? "",
            description: p.description ?? "",
            features: features.join("\n"),
            specs: Object.entries(specs).map(([k, v]) => `${k}: ${v}`).join("\n"),
            price: String(p.price ?? ""),
            compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : "",
            stock: String(p.stock ?? 0),
            lowStockThreshold: String(p.lowStockThreshold ?? 5),
            categoryId: p.categoryId ?? categories[0]?.id ?? "",
            images: (p.images ?? []).map((i: any) => i.url),
            variants: (p.variants ?? []).map((v: any) => ({
              id: v.id, name: v.name ?? "", value: v.value ?? "",
              priceAdjustment: String(v.priceAdjustment ?? 0), stock: String(v.stock ?? 0),
            })),
            isActive: p.isActive ?? true,
            isFeatured: p.isFeatured ?? false,
            isLimited: p.isLimited ?? false,
          });
        } catch { /* ignore */ }
      })();
      return () => { cancelled = true; };
    } else {
      setForm(emptyForm(categories[0]?.id ?? ""));
    }
  }, [open, mode, initial, categories]);

  // Auto-slug from name when creating (or until slug is manually edited).
  useEffect(() => {
    if (mode === "create" && !slugTouched) {
      setForm((f) => ({ ...f, slug: slugify(f.name) }));
    }
  }, [form.name, mode, slugTouched]);

  const update = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const price = parseFloat(form.price);
    if (!form.name.trim() || !form.sku.trim() || !form.description.trim() || isNaN(price) || price <= 0) {
      setError("Name, SKU, description and a valid price are required.");
      return;
    }
    if (!form.categoryId) {
      setError("Please pick a category.");
      return;
    }

    const payload: any = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      sku: form.sku.trim(),
      description: form.description.trim(),
      features: form.features.split("\n").map((s) => s.trim()).filter(Boolean),
      specs: form.specs
        .split("\n")
        .map((line) => line.split(":"))
        .filter((kv) => kv.length >= 2 && kv[0].trim())
        .reduce((acc, kv) => {
          const [k, ...rest] = kv;
          acc[k.trim()] = rest.join(":").trim();
          return acc;
        }, {} as Record<string, string>),
      price,
      compareAtPrice: form.compareAtPrice ? parseFloat(form.compareAtPrice) : undefined,
      stock: parseInt(form.stock || "0", 10) || 0,
      lowStockThreshold: parseInt(form.lowStockThreshold || "5", 10) || 5,
      categoryId: form.categoryId,
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      isLimited: form.isLimited,
      images: form.images.filter(Boolean).map((url) => ({ url })),
      variants: form.variants
        .filter((v) => v.name.trim() && v.value.trim())
        .map((v) => ({
          ...(v.id ? { id: v.id } : {}),
          name: v.name.trim(),
          value: v.value.trim(),
          priceAdjustment: parseFloat(v.priceAdjustment || "0") || 0,
          stock: parseInt(v.stock || "0", 10) || 0,
        })),
    };

    setSaving(true);
    try {
      await onSubmit(payload);
      onDone();
    } catch (err: any) {
      const msg = err.message || "Save failed";
      setError(msg === "SLUG_TAKEN" ? "That slug is already in use." : msg === "SKU_TAKEN" ? "That SKU is already in use." : msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto border-white/10 bg-[#140d2e] text-white scrollbar-luxe">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "New product" : `Edit · ${initial?.name}`}</DialogTitle>
          <DialogDescription className="text-white/50">
            {mode === "create" ? "Add a new piece to the catalogue." : "Adjust product details, inventory and variants."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Name *">
              <Input value={form.name} onChange={(e) => update({ name: e.target.value })} className={inputCls} placeholder="Obsidian Reference Headphones" />
            </Field>
            <Field label="Slug">
              <Input value={form.slug} onChange={(e) => { update({ slug: e.target.value }); setSlugTouched(true); }} className={inputCls} placeholder="obsidian-reference-headphones" />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="SKU *">
              <Input value={form.sku} onChange={(e) => update({ sku: e.target.value })} className={inputCls} placeholder="OBS-HP-001" />
            </Field>
            <Field label="Category *">
              <Select value={form.categoryId} onValueChange={(v) => update({ categoryId: v })}>
                <SelectTrigger className={cn(inputCls, "w-full")}><SelectValue placeholder="Choose category" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field label="Description *">
            <Textarea value={form.description} onChange={(e) => update({ description: e.target.value })} rows={3} className={inputCls} placeholder="Reference-grade titanium headphones, hand-assembled in the atelier." />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Features (one per line)">
              <Textarea value={form.features} onChange={(e) => update({ features: e.target.value })} rows={4} className={inputCls} placeholder={"Planar magnetic drivers\nHand-stitched leather\nDetachable cable"} />
            </Field>
            <Field label="Specs (key: value per line)">
              <Textarea value={form.specs} onChange={(e) => update({ specs: e.target.value })} rows={4} className={inputCls} placeholder={"Impedance: 32 Ω\nWeight: 380 g\nFrequency: 10–40 kHz"} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Field label="Price * ($)">
              <Input type="number" step="0.01" min="0" value={form.price} onChange={(e) => update({ price: e.target.value })} className={inputCls} placeholder="1290" />
            </Field>
            <Field label="Compare-at ($)">
              <Input type="number" step="0.01" min="0" value={form.compareAtPrice} onChange={(e) => update({ compareAtPrice: e.target.value })} className={inputCls} placeholder="1490" />
            </Field>
            <Field label="Stock">
              <Input type="number" min="0" value={form.stock} onChange={(e) => update({ stock: e.target.value })} className={inputCls} placeholder="25" />
            </Field>
            <Field label="Low-stock threshold">
              <Input type="number" min="0" value={form.lowStockThreshold} onChange={(e) => update({ lowStockThreshold: e.target.value })} className={inputCls} placeholder="5" />
            </Field>
          </div>

          <Field label="Image URLs">
            <div className="space-y-2">
              {form.images.map((url, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={url}
                    onChange={(e) => {
                      const next = [...form.images];
                      next[i] = e.target.value;
                      update({ images: next });
                    }}
                    className={inputCls}
                    placeholder="https://res.cloudinary.com/…/obsidian-headphones.jpg"
                  />
                  <Button type="button" size="icon" variant="ghost" className="h-9 w-9 shrink-0 text-white/55 hover:bg-[var(--obs-pink)]/10 hover:text-[var(--obs-pink)]" onClick={() => update({ images: form.images.filter((_, idx) => idx !== i) })}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" className="border-white/10 bg-transparent text-white/70 hover:bg-white/5 hover:text-white" onClick={() => update({ images: [...form.images, ""] })}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add image
              </Button>
            </div>
          </Field>

          <Field label="Variants">
            <div className="space-y-2">
              {form.variants.map((v, i) => (
                <div key={i} className="grid grid-cols-1 gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3 sm:grid-cols-[1fr_1fr_120px_100px_auto]">
                  <Input value={v.name} onChange={(e) => { const next = [...form.variants]; next[i] = { ...v, name: e.target.value }; update({ variants: next }); }} className={inputCls} placeholder="Name (e.g. Color)" />
                  <Input value={v.value} onChange={(e) => { const next = [...form.variants]; next[i] = { ...v, value: e.target.value }; update({ variants: next }); }} className={inputCls} placeholder="Value (e.g. Obsidian Black)" />
                  <Input type="number" step="0.01" value={v.priceAdjustment} onChange={(e) => { const next = [...form.variants]; next[i] = { ...v, priceAdjustment: e.target.value }; update({ variants: next }); }} className={inputCls} placeholder="Adj $" />
                  <Input type="number" min="0" value={v.stock} onChange={(e) => { const next = [...form.variants]; next[i] = { ...v, stock: e.target.value }; update({ variants: next }); }} className={inputCls} placeholder="Stock" />
                  <Button type="button" size="icon" variant="ghost" className="h-9 w-9 text-white/55 hover:bg-[var(--obs-pink)]/10 hover:text-[var(--obs-pink)]" onClick={() => update({ variants: form.variants.filter((_, idx) => idx !== i) })}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" className="border-white/10 bg-transparent text-white/70 hover:bg-white/5 hover:text-white" onClick={() => update({ variants: [...form.variants, { name: "", value: "", priceAdjustment: "0", stock: "0" }] })}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add variant
              </Button>
            </div>
          </Field>

          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-3">
            <Toggle label="Active" desc="Visible in store" checked={form.isActive} onChange={(v) => update({ isActive: v })} />
            <Toggle label="Featured" desc="Shown as signature" checked={form.isFeatured} onChange={(v) => update({ isFeatured: v })} />
            <Toggle label="Limited" desc="Marked as limited edition" checked={form.isLimited} onChange={(v) => update({ isLimited: v })} />
          </div>

          {error ? (
            <p className="rounded-lg border border-[var(--obs-pink)]/30 bg-[var(--obs-pink)]/10 px-3 py-2 text-sm text-[#ff9bb0]">{error}</p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="ghost" className="text-white/55 hover:bg-white/5 hover:text-white" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving} className="bg-gradient-to-r from-[var(--obs-purple)] to-[var(--obs-pink)] text-white hover:opacity-90">
              {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
              {mode === "create" ? "Create product" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const inputCls = "border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60 focus-visible:ring-[var(--obs-purple)]/20";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">{label}</Label>
      {children}
    </div>
  );
}

function Toggle({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5">
      <Switch checked={checked} onCheckedChange={onChange} />
      <span>
        <span className="block text-sm font-medium text-white">{label}</span>
        <span className="block text-[11px] text-white/40">{desc}</span>
      </span>
    </label>
  );
}
