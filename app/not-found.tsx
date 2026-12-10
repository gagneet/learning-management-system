// @featuretrace:notifications — NOT-5: a bad address shows plain words and a way back (the reader's Home, Help, or Sign in).
// Layer: frontend
// Data flow: unknown route / notFound() → session role → roleHome() link (global)
// Related: app/error.tsx
//          lib/navigation.ts (roleHome)
// Tests: tests/api/error-pages.test.ts
import Link from "next/link";
import { auth } from "@/lib/auth";
import { roleHome } from "@/lib/navigation";
import { PageBody } from "@/components/templates/PageBody";

const button = "inline-flex min-h-11 items-center justify-center rounded-[10px] px-4 text-base font-semibold focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400";
const primary = `${button} bg-[var(--role-ink,#1C2430)] text-white hover:brightness-110 dark:bg-white dark:text-ink`;
const secondary = `${button} border border-line-hover bg-white text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white`;

export default async function NotFound() {
  // A failed session read must not turn a 404 into a crash: treat it as signed out.
  const session = await auth().catch(() => null);
  const role = session?.user?.role;
  return (
    <PageBody width="form" className="text-base">
      <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink dark:text-white">We couldn&apos;t find that page.</h1>
      <p className="text-ink-2 dark:text-gray-300">The link may be old, or the address may have a typo.</p>
      <div className="flex flex-wrap gap-3">
        <Link href={roleHome(role)} className={primary}>Home</Link>
        {!session && <Link href="/login" className={secondary}>Sign in</Link>}
        <Link href="/support" className={secondary}>Help</Link>
      </div>
    </PageBody>
  );
}
