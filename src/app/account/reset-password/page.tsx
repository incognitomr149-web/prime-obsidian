import { Suspense } from "react";
import { AuthSplitLayout, AuthCard, AuthEyebrow } from "@/components/account/auth-split-layout";
import { ResetPasswordForm } from "@/components/account/reset-password-form";

export const metadata = { title: "Reset Password" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = params.token;

  return (
    <AuthSplitLayout
      eyebrow="OBSIDIAN · RECOVERY"
      headline="Choose a new password."
      sub="Set a strong new password for your OBSIDIAN account."
    >
      <AuthCard>
        <AuthEyebrow>Reset password</AuthEyebrow>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">New password</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {token
            ? "Enter your new password below."
            : "Invalid or missing reset token. Please request a new link."}
        </p>
        <div className="mt-6">
          <Suspense fallback={null}>
            {token ? (
              <ResetPasswordForm token={token} />
            ) : (
              <p className="text-sm text-rose-700">
                No reset token was provided.{" "}
                <a href="/account/forgot-password" className="underline">
                  Request a new link
                </a>
                .
              </p>
            )}
          </Suspense>
        </div>
      </AuthCard>
    </AuthSplitLayout>
  );
}
