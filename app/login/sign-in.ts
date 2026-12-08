// @featuretrace:marketing-site — /login submit: next-auth signIn (redirect: false), then one normal page load of /dashboard.
// Layer: frontend
// Data flow: email + password → signIn("credentials") → open("/dashboard") → 307 to the role home (global)
// Why a page load: router.push + router.refresh fetched /dashboard twice and re-prefetched the sidebar, ~0.7 s more at 150 ms RTT (WF-13b)
// Related: app/login/LoginForm.tsx, app/dashboard/page.tsx
// Tests: tests/api/login-sign-in.test.ts
import type { SignInResponse } from "next-auth/react";

export interface SignInDeps {
  signIn: (provider: "credentials", options: { email: string; password: string; redirect: false }) => Promise<SignInResponse | undefined>;
  open: (href: string) => void;
}

/** Signs in and opens the dashboard; returns the message to show, or null once the dashboard is loading. */
export async function signInAndOpenDashboard(email: string, password: string, deps: SignInDeps): Promise<string | null> {
  try {
    const result = await deps.signIn("credentials", { email, password, redirect: false });
    if (result?.error) return "Invalid email or password";
    deps.open("/dashboard");
    return null;
  } catch (err) {
    console.error("Login error:", err);
    return "An error occurred during sign in. Please try again.";
  }
}
