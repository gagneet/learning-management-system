// @featuretrace:page-templates — Table styling for list pages (template B): mono uppercase header on #F6F4EF, warm row dividers, scrolls on phones.
// Layer: frontend
// Related: components/list/SortHeader.tsx
// Tests: tests/api/page-templates.test.ts
import type { ReactNode } from "react";

export const TH = "px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.06em] text-ink-2 dark:text-gray-300"; // ink-3 is 4.39:1 on the #F6F4EF header
export const TD = "px-4 py-3 align-top text-[13px] text-ink dark:text-gray-100";

/** A card holding a real <table>; pass <thead>/<tbody> as children, using TH / TD class strings. */
export function DataTable({ caption, children, minWidth = 640 }: { caption: string; children: ReactNode; minWidth?: number }) {
  return (
    <div className="relative overflow-x-auto rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800" tabIndex={0} role="region" aria-label="Scrollable content">
      <table className="w-full border-collapse [&_tbody_tr]:border-t [&_tbody_tr]:border-line-soft dark:[&_tbody_tr]:border-gray-700 [&_thead]:bg-[#F6F4EF] dark:[&_thead]:bg-gray-900" style={{ minWidth }}>
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}
