import { AuthSplitLayout, AuthCard, AuthEyebrow } from "@/components/account/auth-split-layout";
import { RegisterForm } from "@/components/account/register-form";

export const metadata = { title: "Create Account" };

export default function RegisterPage() {
  return (
    <AuthSplitLayout
      eyebrow="OBSIDIAN · JOIN"
      headline="Become an atelier member."
      sub="Unlock priority allocations, limited-edition drops, and concierge access — considered to the last detail."
      quote={{
        body:
          "I joined for the headphones. I stayed for the lifetime concierge and the limited drops no one else can get.",
        author: "Marcus T.",
        title: "Atelier member · 2 years",
      }}
    >
      <AuthCard>
        <AuthEyebrow>Create account</AuthEyebrow>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">Begin your collection</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Membership is free. Verify your email after sign-up to unlock all features.
        </p>
        <div className="mt-6">
          <RegisterForm />
        </div>
      </AuthCard>
    </AuthSplitLayout>
  );
}
