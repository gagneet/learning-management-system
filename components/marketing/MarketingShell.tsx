// @featuretrace:marketing-site — Public page frame: the public header and footer around a 1200 px content column.
// Layer: frontend
// Data flow: app/{page,features,about,contact,support,docs,privacy,terms} → MarketingShell → MarketingSession (WEB-9: server session) → Header + page + Footer
// Related: components/Header.tsx, components/Footer.tsx, components/templates/DocPage.tsx
// Tests: tests/api/marketing-pages.test.ts
import type { ReactNode } from "react";
import Header from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MarketingSession } from "./MarketingSession";

/** Header + page + site footer. The page supplies its own <main id="main-content"> (MarketingMain or DocPage). */
export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <MarketingSession>
      <div className="flex min-h-screen flex-col bg-paper dark:bg-gray-900">
        <Header />
        {children}
        <Footer />
      </div>
    </MarketingSession>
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

// Class names live in ./styles (client-safe: this file reads the session on the server).
export { pillPrimary, pillSecondary, textLink } from "./styles";
