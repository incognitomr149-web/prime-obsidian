import { Suspense } from "react";
import { AuthSplitLayout, AuthCard, AuthEyebrow } from "@/components/account/auth-split-layout";
import { VerifyEmailClient } from "@/components/account/verify-email-client";

export const metadata = { title: "Verify Email" };

export default function VerifyEmailPage() {
  return (
    <AuthSplitLayout
      eyebrow="OBSIDIAN · VERIFY"
      headline="Confirm your email."
      sub="One last step — we're confirming your membership at OBSIDIAN."
    >
      <AuthCard>
        <AuthEyebrow>Email verification</AuthEyebrow>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">Verifying your address</h2>
        <div className="mt-6">
          <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
            <VerifyEmailClient />
          </Suspense>
        </div>
      </AuthCard>
    </AuthSplitLayout>
  );
}
