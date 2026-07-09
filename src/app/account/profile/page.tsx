import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { AccountShell } from "@/components/account/account-shell";
import { ProfileManager } from "@/components/account/profile-manager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/account/login");

  const full = await db.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      avatarUrl: true,
      role: true,
      emailVerified: true,
      createdAt: true,
    },
  });
  if (!full) redirect("/account/login");

  return (
    <AccountShell isAdmin={full.role === "ADMIN"}>
      <header className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
          Account · Profile
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Profile settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your identity, contact details, and password.
        </p>
      </header>
      <ProfileManager initial={full} />
    </AccountShell>
  );
}
