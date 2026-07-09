import { AuthSplitLayout, AuthCard, AuthEyebrow } from "@/components/account/auth-split-layout";
import { ForgotPasswordForm } from "@/components/account/forgot-password-form";

export const metadata = { title: "Forgot Password" };

export default function ForgotPasswordPage() {
  return (
    <AuthSplitLayout
      eyebrow="OBSIDIAN · RECOVERY"
      headline="Reset your password."
      sub="Enter your email and we'll send you a secure link to choose a new password."
    >
      <AuthCard>
        <AuthEyebrow>Password recovery</AuthEyebrow>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">Forgot your password?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          No worries — it happens to the best collectors.
        </p>
        <div className="mt-6">
          <ForgotPasswordForm />
        </div>
      </AuthCard>
    </AuthSplitLayout>
  );
}
