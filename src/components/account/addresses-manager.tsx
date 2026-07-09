"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Pencil, Trash2, Loader2, MapPin, Check, Star } from "lucide-react";
import { toast } from "sonner";

import { addressSchema, type AddressInput } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";

type Address = {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

type ListResponse = { success: true; data: { addresses: Address[] } } | { success: false; error: string };
type MutResponse = { success: true; data: { address: Address } } | { success: false; error: string; details?: Record<string, string> };

export function AddressesManager() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);

  const { data: addresses, isLoading } = useQuery({
    queryKey: ["account", "addresses"],
    queryFn: async () => {
      const res = await fetch("/api/addresses", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load addresses");
      const json = (await res.json()) as ListResponse;
      if (!json.success) throw new Error(json.error);
      return json.data.addresses;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/addresses/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed to delete");
      return id;
    },
    onSuccess: () => {
      toast.success("Address removed");
      qc.invalidateQueries({ queryKey: ["account", "addresses"] });
    },
    onError: () => toast.error("Could not remove address"),
  });

  function openCreate() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(a: Address) {
    setEditing(a);
    setOpen(true);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {addresses?.length ?? 0} saved address{(addresses?.length ?? 0) === 1 ? "" : "es"}
        </p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate} className="rounded-full bg-primary">
              <Plus className="mr-1.5 h-4 w-4" /> Add address
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit address" : "New address"}</DialogTitle>
              <DialogDescription>
                {editing ? "Update the details below." : "Save a shipping or billing address."}
              </DialogDescription>
            </DialogHeader>
            <AddressForm
              key={editing?.id ?? "new"}
              address={editing}
              onDone={() => setOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-black/5" />
          ))}
        </div>
      ) : addresses && addresses.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <div
              key={a.id}
              className={cn(
                "relative rounded-2xl border bg-white p-5 shadow-sm transition-shadow hover:shadow-luxe",
                a.isDefault ? "border-primary/30 ring-1 ring-primary/20" : "border-black/5",
              )}
            >
              <div className="flex items-start justify-between">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
                  <MapPin className="h-4 w-4" />
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(a)}
                    aria-label="Edit address"
                    className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-black/5 hover:text-foreground"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteMutation.mutate(a.id)}
                    aria-label="Delete address"
                    disabled={deleteMutation.isPending}
                    className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-rose-50 hover:text-rose-700"
                  >
                    {deleteMutation.isPending && deleteMutation.variables === a.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              <p className="mt-3 text-sm font-semibold">{a.fullName}</p>
              <p className="text-xs text-muted-foreground">{a.phone}</p>
              <address className="mt-2 text-xs not-italic text-foreground/80">
                {a.line1}
                {a.line2 ? <br /> : null}
                {a.line2}
                <br />
                {a.city}
                {a.state ? `, ${a.state}` : ""} {a.postalCode}
                <br />
                {a.country}
              </address>
              {a.isDefault && (
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide-luxe text-primary">
                  <Star className="h-2.5 w-2.5" /> Default
                </span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-black/10 bg-white/50 p-10 text-center">
          <MapPin className="mx-auto h-8 w-8 text-muted-foreground/50" />
          <p className="mt-3 text-sm font-medium">No saved addresses</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Add your first shipping address to speed up checkout.
          </p>
        </div>
      )}
    </div>
  );
}

function AddressForm({ address, onDone }: { address: Address | null; onDone: () => void }) {
  const qc = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<AddressInput>({
    resolver: zodResolver(addressSchema),
    defaultValues: address
      ? {
          fullName: address.fullName,
          phone: address.phone,
          line1: address.line1,
          line2: address.line2 ?? "",
          city: address.city,
          state: address.state ?? "",
          postalCode: address.postalCode,
          country: address.country,
          isDefault: address.isDefault,
        }
      : {
          fullName: "",
          phone: "",
          line1: "",
          line2: "",
          city: "",
          state: "",
          postalCode: "",
          country: "Bangladesh",
          isDefault: false,
        },
  });

  async function onSubmit(values: AddressInput) {
    setSubmitting(true);
    try {
      const res = await fetch(
        address ? `/api/addresses/${address.id}` : "/api/addresses",
        {
          method: address ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
          credentials: "include",
        },
      );
      const json = (await res.json()) as MutResponse;
      if (!res.ok || !json.success) {
        const msg = json.details ? Object.values(json.details)[0] : json.error ?? "Failed";
        toast.error(msg);
        return;
      }
      toast.success(address ? "Address updated" : "Address saved");
      qc.invalidateQueries({ queryKey: ["account", "addresses"] });
      onDone();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">Full name</FormLabel>
                <FormControl>
                  <Input {...field} className="h-10" disabled={submitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">Phone</FormLabel>
                <FormControl>
                  <Input {...field} className="h-10" disabled={submitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="line1"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">Address line 1</FormLabel>
              <FormControl>
                <Input {...field} className="h-10" disabled={submitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="line2"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">
                Address line 2 <span className="text-muted-foreground">(optional)</span>
              </FormLabel>
              <FormControl>
                <Input {...field} className="h-10" disabled={submitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="city"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">City</FormLabel>
                <FormControl>
                  <Input {...field} className="h-10" disabled={submitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="state"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">
                  State <span className="text-muted-foreground">(optional)</span>
                </FormLabel>
                <FormControl>
                  <Input {...field} className="h-10" disabled={submitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="postalCode"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">Postal code</FormLabel>
                <FormControl>
                  <Input {...field} className="h-10" disabled={submitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="country"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">Country</FormLabel>
                <FormControl>
                  <Input {...field} className="h-10" disabled={submitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="isDefault"
          render={({ field }) => (
            <FormItem>
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(Boolean(v))}
                  disabled={submitting}
                />
                <span>Set as default address</span>
              </label>
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onDone} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting} className="bg-primary">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving…
              </>
            ) : (
              <>
                <Check className="h-4 w-4" /> {address ? "Save changes" : "Save address"}
              </>
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
