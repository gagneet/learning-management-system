'use client';
// @featuretrace:marketing-site — /login (template F, split screen): brand panel | email + password form, young-learner help with the centre device switch, demo accounts.
// Layer: frontend
// Data flow: form → next-auth signIn("credentials", redirect: false) (CSRF token handled by next-auth/react) → /dashboard
// Related: components/marketing/LoginAside.tsx, components/CentreDeviceToggle.tsx, tests/helpers/login.ts
// Tests: tests/login.spec.ts (selectors: "Email Address", "Password" textboxes, "Sign In" button)
import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ChevronDown, Eye, EyeOff, Loader2 } from "lucide-react";
import CentreDeviceToggle from "@/components/CentreDeviceToggle";
import { LoginAside } from "@/components/marketing/LoginAside";
import { inputClass, labelClass, primaryButton } from "@/components/templates/FormPage";

type DemoRole = "student" | "teacher" | "parent" | "supervisor" | "admin";

const DEMO: { role: DemoRole; label: string; email: string; password: string }[] = [
  { role: "student", label: "Student", email: "student@lms.com", password: "student123" },
  { role: "teacher", label: "Teacher", email: "teacher@lms.com", password: "teacher123" },
  { role: "parent", label: "Parent", email: "parent1@lms.com", password: "admin123" },
  { role: "supervisor", label: "Supervisor", email: "supervisor@lms.com", password: "admin123" },
  { role: "admin", label: "Admin", email: "admin@lms.com", password: "admin123" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid email or password");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("An error occurred during sign in. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const quickFill = (role: DemoRole) => {
    const d = DEMO.find((x) => x.role === role);
    if (!d) return;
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

          <section aria-labelledby="demo-title" className="flex flex-col gap-3">
            <h2 id="demo-title" className="text-sm font-semibold text-ink dark:text-white">
              Try a demo account
            </h2>
            <p className="-mt-2 text-[13px] text-ink-2 dark:text-gray-300">Fills in the form with a seeded account; then press Sign In.</p>
            <div className="flex flex-wrap gap-2">
              {DEMO.map((d) => (
                <button
                  key={d.role}
                  type="button"
                  onClick={() => quickFill(d.role)}
                  className="inline-flex min-h-11 items-center rounded-full border border-line-hover bg-white px-4 text-sm text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:border-gray-400"
                >
                  {d.label}
                </button>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
