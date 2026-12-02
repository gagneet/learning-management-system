// @featuretrace:marketing-site — Public page frame: the public header and footer around a 1200 px content column.
// Layer: frontend
// Data flow: app/{page,features,about,contact,support,docs,privacy,terms,gdpr} → MarketingShell → Header + page + Footer
// Related: components/Header.tsx, components/Footer.tsx, components/templates/DocPage.tsx
// Tests: tests/api/marketing-pages.test.ts
import type { ReactNode } from "react";
import Header from "@/components/Header";
import { Footer } from "@/components/Footer";

/** Header + page + site footer. The page supplies its own <main id="main-content"> (MarketingMain or DocPage). */
export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper dark:bg-gray-900">
      <Header />
      {children}
      <Footer />
    </div>
  );
}

export function MarketingMain({ children }: { children: ReactNode }) {
  return (
    <main id="main-content" className="flex-1 scroll-mt-20">
      {children}
    </main>
  );
}

/** The 1200 px marketing content column with the public gutters. */
export function Column({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1200px] px-4 sm:px-6 ${className}`}>{children}</div>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="font-mono text-xs uppercase tracking-[0.06em] text-ink-2 dark:text-gray-300">{children}</p>;
}

/** Same dark pill as the header's "Book a demo". */
export const pillPrimary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-[15px] font-medium text-white transition-colors duration-150 hover:bg-[#10161F] dark:bg-white dark:text-ink dark:hover:bg-gray-200";
export const pillSecondary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-hover bg-white px-5 text-[15px] font-medium text-ink transition-colors duration-150 hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:border-gray-400";
export const textLink = "font-medium text-ink underline underline-offset-4 hover:no-underline dark:text-white";
