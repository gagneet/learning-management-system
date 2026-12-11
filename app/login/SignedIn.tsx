// @featuretrace:wayfinding — WEB-9: /login for someone already signed in: who they are, the way to their dashboard, and Sign out. No form.
// Layer: frontend
// Data flow: app/login/page.tsx (auth() + signInBlocked) → this notice → roleHome · signOut server action (global)
// Related: app/login/page.tsx, components/marketing/LoginAside.tsx, lib/navigation.ts (roleHome)
import Link from "next/link";
import { LoginAside } from "@/components/marketing/LoginAside";
import { pillPrimary, pillSecondary } from "@/components/marketing/MarketingShell";
import { signOut } from "@/lib/auth";
import { roleHome } from "@/lib/navigation";

async function signOutAction() {
  "use server";
  await signOut({ redirectTo: "/login" });
}

export function SignedIn({ name, role }: { name: string; role: string }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] dark:bg-gray-900">
      <LoginAside />
      <main id="main-content" className="flex flex-1 scroll-mt-20 items-start justify-center px-4 py-10 sm:px-8 lg:items-center lg:py-16">
        <div className="flex w-full max-w-[420px] flex-col gap-7">
          <header className="flex flex-col gap-1.5">
            <p className="font-mono text-xs uppercase tracking-[0.06em] text-ink-2 dark:text-gray-300">Sign in</p>
            <h1 className="text-[30px] font-semibold tracking-[-0.02em] text-ink dark:text-white">You&apos;re signed in as {name}.</h1>
            <p className="text-[15px] text-ink-2 dark:text-gray-300">To sign in as someone else, sign out first.</p>
          </header>
          <div className="flex flex-wrap gap-3">
            <Link href={roleHome(role)} className={pillPrimary}>
              Go to dashboard
            </Link>
            <form action={signOutAction}>
              <button type="submit" className={pillSecondary}>
                Sign out
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
