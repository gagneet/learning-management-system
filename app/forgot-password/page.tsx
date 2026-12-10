// @featuretrace:forgot-password — OPS-11: /forgot-password (no sign-in): ask for a link by email. Not found while email is off.
// Layer: frontend
// Data flow: forgotPasswordEnabled → ForgotForm → POST /api/auth/forgot-password → the emailed /invite/[token] link (global)
// Related: app/forgot-password/ForgotForm.tsx, app/api/auth/forgot-password/route.ts, app/login/LoginForm.tsx
// Tests: tests/api/forgot-password.test.ts (route and rules)
import Link from "next/link";
import { notFound } from "next/navigation";
import { forgotPasswordEnabled } from "@/lib/password-reset";
import { FormPage, FormSection } from "@/components/templates";
import ForgotForm from "./ForgotForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPasswordPage() {
  if (!forgotPasswordEnabled()) notFound();
  return (
    <FormPage title="Forgot your password?" description="Type the email address you sign in with. We'll email you a link to choose a new password.">
      <FormSection title="Your email">
        <ForgotForm />
      </FormSection>
      <p className="text-sm text-ink-2 dark:text-gray-300">
        <Link href="/login" className="underline">Back to sign in</Link>
      </p>
    </FormPage>
  );
}
