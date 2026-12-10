"use client";
// @featuretrace:notifications — NOT-5: a crash shows plain words, Try again and Home; never the error text.
// Layer: frontend
// Data flow: render error → this boundary → reset() or /dashboard (which sends each role to its Home); digest to the console only (global)
// Related: app/not-found.tsx
//          components/ui/Banner.tsx
// Tests: tests/api/error-pages.test.ts
import Link from "next/link";
import { useEffect } from "react";
import { PageBody } from "@/components/templates/PageBody";
import { Banner } from "@/components/ui/Banner";

const button = "inline-flex min-h-11 items-center justify-center rounded-[10px] px-4 text-base font-semibold focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // The server already logged the full error; the digest lets support match this crash to that log line.
  useEffect(() => console.error("Page error", error.digest ?? "(no digest)"), [error]);

  return (
    <PageBody width="form" className="text-base">
      <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink dark:text-white">Something went wrong on this page.</h1>
      <Banner tone="danger" className="text-base">
        It wasn&apos;t something you did. Try again, or go back to Home.
      </Banner>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={`${button} bg-[var(--role-ink,#1C2430)] text-white hover:brightness-110 dark:bg-white dark:text-ink`}>
          Try again
        </button>
        <Link href="/dashboard" className={`${button} border border-line-hover bg-white text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white`}>
          Home
        </Link>
      </div>
    </PageBody>
  );
}
