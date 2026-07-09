"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FolderTree, Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { AdminPageHeader, AdminCard } from "@/components/admin/admin-page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import type { AdminCategoryRow } from "@/app/admin/categories/page";

type FormState = {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  parentId: string;
};

function emptyForm(): FormState {
  return { name: "", slug: "", description: "", imageUrl: "", parentId: "" };
}

function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);
}

export function CategoriesManager({ rows }: { rows: AdminCategoryRow[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminCategoryRow | null>(null);
  const [deleting, setDeleting] = useState<AdminCategoryRow | null>(null);

  return (
    <div>
      <AdminPageHeader
        title="Categories"
        description={`${rows.length} categor${rows.length === 1 ? "y" : "ies"} organising the catalogue`}
        icon={FolderTree}
        actions={
          <Button onClick={() => setCreating(true)} className="bg-gradient-to-r from-[var(--obs-purple)] to-[var(--obs-pink)] text-white hover:opacity-90">
            <Plus className="mr-1.5 h-4 w-4" /> New category
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.length === 0 ? (
          <AdminCard className="col-span-full p-10 text-center text-white/40">No categories yet — create your first one.</AdminCard>
        ) : (
          rows.map((c) => (
            <AdminCard key={c.id} className="group p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/5 ring-1 ring-white/10">
                    {c.imageUrl ? (
                      
                      <img src={c.imageUrl} alt={c.name} className="h-full w-full object-cover" />
                    ) : (
                      <FolderTree className="h-4 w-4 text-white/35" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-white">{c.name}</p>
                    <p className="font-mono text-[11px] text-white/40">/{c.slug}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-white/55 hover:bg-white/5 hover:text-white" onClick={() => setEditing(c)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-white/55 hover:bg-[var(--obs-pink)]/10 hover:text-[var(--obs-pink)]" onClick={() => setDeleting(c)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {c.description ? (
                <p className="mt-3 line-clamp-2 text-sm text-white/55">{c.description}</p>
              ) : (
                <p className="mt-3 text-sm italic text-white/30">No description</p>
              )}
              <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3">
                <StatusBadge tone="slate">{c.productsCount} product{c.productsCount === 1 ? "" : "s"}</StatusBadge>
                <span className="text-[11px] text-white/35">{new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</span>
              </div>
            </AdminCard>
          ))
        )}
      </div>

      <CategoryDialog
        open={creating}
        onOpenChange={setCreating}
        mode="create"
        rows={rows}
        initial={null}
        onDone={() => { setCreating(false); toast.success("Category created"); router.refresh(); }}
      />
      <CategoryDialog
        open={!!editing}
        onOpenChange={(o) => { if (!o) setEditing(null); }}
        mode="edit"
        rows={rows}
        initial={editing}
        onDone={() => { setEditing(null); toast.success("Category updated"); router.refresh(); }}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }}>
        <AlertDialogContent className="border-white/10 bg-[#140d2e] text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/55">
              {deleting && deleting.productsCount > 0
                ? `This category still has ${deleting.productsCount} product(s) assigned. Reassign them first.`
                : "This permanently removes the category. This action cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/10 bg-transparent text-white/70 hover:bg-white/5 hover:text-white">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[var(--obs-pink)] text-white hover:bg-[var(--obs-pink)]/90"
              disabled={!!deleting && deleting.productsCount > 0}
              onClick={async (e) => {
                e.preventDefault();
                if (!deleting) return;
                try {
                  const res = await fetch(`/api/admin/categories/${deleting.id}`, { method: "DELETE" });
                  const json = await res.json();
                  if (!json.success) throw new Error(json.error || "Delete failed");
                  toast.success("Category deleted");
                  setDeleting(null);
                  router.refresh();
                } catch (err: any) {
                  toast.error(err.message || "Could not delete");
                }
              }}
            >
              Delete category
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CategoryDialog({
  open,
  onOpenChange,
  mode,
  rows,
  initial,
  onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  mode: "create" | "edit";
  rows: AdminCategoryRow[];
  initial: AdminCategoryRow | null;
  onDone: () => void;
}) {
  const [form, setForm] = useState<FormState>(emptyForm());
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (mode === "edit" && initial) {
      setForm({
        name: initial.name,
        slug: initial.slug,
        description: initial.description ?? "",
        imageUrl: initial.imageUrl ?? "",
        parentId: initial.parentId ?? "",
      });
      setSlugTouched(true);
    } else {
      setForm(emptyForm());
      setSlugTouched(false);
    }
  }, [open, mode, initial]);

  const update = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.name.trim()) {
      setError("Name is required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        description: form.description.trim() || undefined,
        imageUrl: form.imageUrl.trim() || undefined,
        parentId: form.parentId || null,
      };
      const url = mode === "create" ? "/api/admin/categories" : `/api/admin/categories/${initial?.id}`;
      const method = mode === "create" ? "POST" : "PATCH";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const json = await res.json();
      if (!json.success) throw new Error(json.error === "SLUG_TAKEN" ? "That slug is already in use." : json.error || "Save failed");
      onDone();
    } catch (err: any) {
      setError(err.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  // Auto-slug from name when creating and slug untouched.
  const effectiveSlug = mode === "create" && !slugTouched ? slugify(form.name) : form.slug;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-white/10 bg-[#140d2e] text-white">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "New category" : `Edit · ${initial?.name}`}</DialogTitle>
          <DialogDescription className="text-white/50">
            {mode === "create" ? "Add a new collection to organise products." : "Adjust this category's details."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Name *</Label>
            <Input
              value={form.name}
              onChange={(e) => {
                update({ name: e.target.value });
                if (mode === "create" && !slugTouched) update({ slug: slugify(e.target.value) });
              }}
              className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
              placeholder="Workspace"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Slug</Label>
            <Input
              value={effectiveSlug}
              onChange={(e) => { update({ slug: e.target.value }); setSlugTouched(true); }}
              className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
              placeholder="workspace"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
              rows={3}
              className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
              placeholder="Tools and instruments for the considered desk."
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Image URL</Label>
            <Input
              value={form.imageUrl}
              onChange={(e) => update({ imageUrl: e.target.value })}
              className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:border-[var(--obs-purple)]/60"
              placeholder="https://res.cloudinary.com/…/workspace.jpg"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-wide-luxe text-white/45">Parent category (optional)</Label>
            <select
              value={form.parentId}
              onChange={(e) => update({ parentId: e.target.value })}
              className="w-full rounded-md border border-white/10 bg-[#140d2e] px-3 py-2 text-sm text-white focus:border-[var(--obs-purple)]/60 focus:outline-none"
            >
              <option value="">— none (top level) —</option>
              {rows.filter((r) => r.id !== initial?.id).map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          {error ? (
            <p className="rounded-lg border border-[var(--obs-pink)]/30 bg-[var(--obs-pink)]/10 px-3 py-2 text-sm text-[#ff9bb0]">{error}</p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="ghost" className="text-white/55 hover:bg-white/5 hover:text-white" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving} className="bg-gradient-to-r from-[var(--obs-purple)] to-[var(--obs-pink)] text-white hover:opacity-90">
              {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
              {mode === "create" ? "Create category" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
