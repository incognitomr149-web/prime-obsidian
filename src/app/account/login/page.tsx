import { Suspense } from "react";
import { AuthSplitLayout, AuthCard, AuthEyebrow } from "@/components/account/auth-split-layout";
import { LoginForm } from "@/components/account/login-form";

export const metadata = { title: "Sign In" };

export default function LoginPage() {
  return (
    <AuthSplitLayout
      eyebrow="OBSIDIAN · MEMBER"
      headline="Welcome back to the atelier."
      sub="Sign in to track allocations, manage your wishlist, and continue your concierge experience."
      quote={{
        body:
          "OBSIDIAN has the most considered unboxing of any technology brand I own. The headphones are reference-grade.",
        author: "Annaliese V.",
        title: "Atelier member · 3 years",
      }}
    >
      <AuthCard>
        <Suspense fallback={null}>
          <AuthEyebrow>Sign in</AuthEyebrow>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">Access your account</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Use your email and password. Demo:{" "}
            <code className="rounded bg-black/5 px-1.5 py-0.5 text-[11px]">demo@obsidian.example.com</code>
          </p>
          <div className="mt-6">
            <LoginForm />
          </div>
        </Suspense>
      </AuthCard>
    </AuthSplitLayout>
  );
}
