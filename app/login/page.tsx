// @featuretrace:demo-logins — /login: a server page so the demo credentials are rendered only when DEMO_LOGINS allows.
// Layer: frontend
// Data flow: request → demoAccounts(process.env) → LoginForm (client) (global)
// Related: lib/demo-accounts.ts, app/login/LoginForm.tsx, lib/password-reset.ts (OPS-11: "Forgot password?" only when email is set up)
// Tests: tests/login.spec.ts, tests/api/demo-accounts.test.ts
import LoginForm from "./LoginForm";
import { demoAccounts } from "@/lib/demo-accounts";
import { forgotPasswordEnabled } from "@/lib/password-reset";

// Read the flag per request, not at build time, so the same build can run with or without demo logins.
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ password?: string }> }) {
  const { password } = await searchParams;
  return <LoginForm demo={demoAccounts(process.env)} passwordSet={password === "set"} canReset={forgotPasswordEnabled()} />;
}
