'use client';
// @featuretrace:marketing-site — /login form (template F, split screen): brand panel | email + password form, young-learner help with the centre device switch, demo accounts (passed in by the server page only when enabled).
// Layer: frontend
// Data flow: form → signInAndOpenDashboard (next-auth signIn("credentials", redirect: false); CSRF token handled by next-auth/react) → page load of /dashboard (global)
// Related: app/login/sign-in.ts, components/marketing/LoginAside.tsx, components/CentreDeviceToggle.tsx, tests/helpers/login.ts
// Tests: tests/api/login-sign-in.test.ts, tests/login.spec.ts (selectors: "Email Address", "Password" textboxes, "Sign In" button)
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { AlertCircle, ChevronDown, Eye, EyeOff, Loader2 } from "lucide-react";
import CentreDeviceToggle from "@/components/CentreDeviceToggle";
import { LoginAside } from "@/components/marketing/LoginAside";
import { inputClass, labelClass, primaryButton } from "@/components/templates/FormPage";
import type { DemoAccount } from "@/lib/demo-accounts";
import { signInAndOpenDashboard } from "./sign-in";

/** `passwordSet`: arrived from an invitation link (R2-5c) with a new password. `canReset`: email is set up, so "Forgot password?" works (OPS-11). */
export default function LoginForm({ demo, passwordSet = false, canReset = false }: { demo: DemoAccount[]; passwordSet?: boolean; canReset?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    const message = await signInAndOpenDashboard(email, password, {
      signIn,
      open: (href) => window.location.assign(href),
    });
    // On success the dashboard is loading: keep "Signing in…" until it replaces this page.
    if (message) {
      setError(message);
      setIsLoading(false);
    }
  };

  const quickFill = (d: DemoAccount) => {
    setEmail(d.email);
    setPassword(d.password);
  };

  return (
    <div className="flex min-h-screen flex-col bg-paper lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] dark:bg-gray-900">
      <LoginAside />

      <main id="main-content" className="flex flex-1 scroll-mt-20 items-start justify-center px-4 py-10 sm:px-8 lg:items-center lg:py-16">
        <div className="flex w-full max-w-[420px] flex-col gap-7">
          <header className="flex flex-col gap-1.5">
            <p className="font-mono text-xs uppercase tracking-[0.06em] text-ink-2 dark:text-gray-300">Sign in</p>
            <h1 className="text-[30px] font-semibold tracking-[-0.02em] text-ink dark:text-white">Welcome back</h1>
            <p className="text-[15px] text-ink-2 dark:text-gray-300">Sign in with the email address your centre set up for you.</p>
          </header>

          {passwordSet && (
            <p role="status" className="rounded-[10px] border border-line bg-white px-3 py-2.5 text-sm text-ink dark:border-gray-700 dark:bg-gray-800 dark:text-white">
              Password set — sign in with your email and new password.
            </p>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5 rounded-card border border-line bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className={labelClass}>
                Email Address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={inputClass}
                placeholder="you@example.com"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className={labelClass}>
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-[10px] text-ink-2 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0E7C86] dark:text-gray-300 dark:hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
                </button>
              </div>
              {canReset ? (
                <Link href="/forgot-password" className="self-start text-sm text-ink-2 underline hover:text-ink dark:text-gray-300 dark:hover:text-white">
                  Forgot password?
                </Link>
              ) : (
                <p className="text-sm text-ink-2 dark:text-gray-300">Forgot your password? Ask your centre for a new sign-in link.</p>
              )}
            </div>

            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="flex items-start gap-2 rounded-[10px] border border-[#F2C4BF] bg-[#FDECEA] px-3 py-2.5 text-sm text-[#9A2A21] dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {error}
              </div>
            )}

            <button type="submit" disabled={isLoading} className={`${primaryButton} w-full`}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Signing in…
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          <details className="group rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-5 text-[15px] font-medium text-ink dark:text-white [&::-webkit-details-marker]:hidden">
              Signing in a young learner?
              <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="flex flex-col gap-4 border-t border-line-soft px-5 pb-5 pt-4 text-sm text-ink-2 dark:border-gray-700 dark:text-gray-300">
              <p>
                Young learners sign in with the email and password their centre set up, usually with a staff member or parent beside them. Their
                home screen then adapts to their age.
              </p>
              <CentreDeviceToggle bare />
            </div>
          </details>

          {demo.length > 0 && <section aria-labelledby="demo-title" className="flex flex-col gap-3">
            <h2 id="demo-title" className="text-sm font-semibold text-ink dark:text-white">
              Try a demo account
            </h2>
            <p className="-mt-2 text-[13px] text-ink-2 dark:text-gray-300">Fills in the form with a seeded account; then press Sign In.</p>
            <div className="flex flex-wrap gap-2">
              {demo.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => quickFill(d)}
                  className="inline-flex min-h-11 items-center rounded-full border border-line-hover bg-white px-4 text-sm text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:border-gray-400"
                >
                  {d.label}
                </button>
              ))}
            </div>
          </section>}
        </div>
      </main>
    </div>
  );
}
