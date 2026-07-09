"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, User, Mail, Phone, Image as ImageIcon, Lock, Check, BadgeCheck } from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";

type Profile = {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  avatarUrl: string | null;
  role: string;
  emailVerified: string | null;
  createdAt: string;
};

const profileSchema = z.object({
  name: z.string().min(2, "Name is required").max(80),
  phone: z.string().max(30).optional().or(z.literal("")),
  avatarUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});
type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[a-z]/, "Include at least one lowercase letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
type PasswordValues = z.infer<typeof passwordSchema>;

export function ProfileManager({ initial }: { initial: Profile }) {
  const router = useRouter();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: initial.name ?? "",
      phone: initial.phone ?? "",
      avatarUrl: initial.avatarUrl ?? "",
    },
  });

  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  async function onProfileSave(values: ProfileValues) {
    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          phone: values.phone || null,
          avatarUrl: values.avatarUrl || null,
        }),
        credentials: "include",
      });
      const json = (await res.json()) as { success: boolean; error?: string; details?: Record<string, string[]> };
      if (!res.ok || !json.success) {
        const msg = json.details ? Object.values(json.details)[0]?.[0] : json.error ?? "Failed";
        toast.error(msg);
        return;
      }
      toast.success("Profile updated");
      router.refresh();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function onPasswordChange(values: PasswordValues) {
    setSavingPassword(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        }),
        credentials: "include",
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        details?: { form?: string; currentPassword?: string[] };
      };
      if (!res.ok || !json.success) {
        const msg =
          json.details?.form ?? json.details?.currentPassword?.[0] ?? json.error ?? "Failed";
        if (json.details?.currentPassword) {
          passwordForm.setError("currentPassword", { message: json.details.currentPassword[0] });
        } else {
          toast.error(msg);
        }
        return;
      }
      toast.success("Password changed. Please sign in again.");
      passwordForm.reset();
      // Sessions are invalidated server-side. Redirect to login.
      setTimeout(() => {
        router.push("/account/login");
      }, 1200);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Identity card */}
      <section className="relative overflow-hidden rounded-2xl border border-black/5 bg-[var(--obs-deep)] p-6 text-white">
        <div className="obs-hero-gradient absolute inset-0" />
        <div className="bg-noise absolute inset-0 opacity-60" />
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/25">
            {initial.avatarUrl ? (
              <img
                src={initial.avatarUrl}
                alt={initial.name ?? "Avatar"}
                className="h-full w-full rounded-2xl object-cover"
              />
            ) : (
              <span className="text-2xl font-semibold">
                {(initial.name ?? initial.email).slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
          <div className="flex-1">
            <p className="text-lg font-semibold tracking-tight">{initial.name ?? "Member"}</p>
            <p className="text-sm text-white/70">{initial.email}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide-luxe text-white">
                {initial.role}
              </span>
              {initial.emailVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide-luxe text-emerald-200">
                  <BadgeCheck className="h-3 w-3" /> Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide-luxe text-amber-200">
                  Unverified
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Profile form */}
      <section className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold tracking-tight">Personal information</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Update your name, contact number and avatar. Email cannot be changed.
        </p>
        <Form {...profileForm}>
          <form
            onSubmit={profileForm.handleSubmit(onProfileSave)}
            className="mt-5 space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={profileForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">
                      Full name
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input {...field} className="h-10 pl-9" disabled={savingProfile} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={profileForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">
                      Phone
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          {...field}
                          className="h-10 pl-9"
                          disabled={savingProfile}
                          placeholder="+880 1XXXXXXXXX"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={profileForm.control}
              name="avatarUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">
                    Avatar URL
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <ImageIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        {...field}
                        className="h-10 pl-9"
                        disabled={savingProfile}
                        placeholder="https://…"
                      />
                    </div>
                  </FormControl>
                  <FormDescription>Link to a square profile image.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="rounded-lg bg-black/[0.03] px-3 py-2 text-xs text-muted-foreground">
              <Mail className="mr-1.5 inline h-3.5 w-3.5" />
              Email · <span className="font-medium text-foreground">{initial.email}</span> (locked)
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={savingProfile} className="bg-primary">
                {savingProfile ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving…
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" /> Save changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </section>

      <Separator />

      {/* Change password */}
      <section className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold tracking-tight">Change password</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          For your security, changing your password will sign you out of all devices.
        </p>
        <Form {...passwordForm}>
          <form
            onSubmit={passwordForm.handleSubmit(onPasswordChange)}
            className="mt-5 space-y-4"
            noValidate
          >
            <FormField
              control={passwordForm.control}
              name="currentPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">
                    Current password
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        {...field}
                        type="password"
                        autoComplete="current-password"
                        className="h-10 pl-9"
                        disabled={savingPassword}
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={passwordForm.control}
                name="newPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">
                      New password
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="password"
                        autoComplete="new-password"
                        className="h-10"
                        disabled={savingPassword}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={passwordForm.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium uppercase tracking-wide-luxe">
                      Confirm new password
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="password"
                        autoComplete="new-password"
                        className="h-10"
                        disabled={savingPassword}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="outline"
                disabled={savingPassword}
                className="border-foreground/30 text-foreground"
              >
                {savingPassword ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Updating…
                  </>
                ) : (
                  "Change password"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </section>
    </div>
  );
}
