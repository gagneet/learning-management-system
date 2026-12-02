// @featuretrace:page-templates — Template D (queue): list sorted by urgency | the item | an action panel. Stacks on small screens.
// Layer: frontend
// Related: app/dashboard/assessor/AssessorQueue.tsx (the designed instance)
// Tests: tests/api/page-templates.test.ts
import type { ReactNode } from "react";

export function QueueLayout({
  header, list, preview, panel, listLabel = "Queue", footer,
}: {
  /** Title + KPIs strip (white bar). */
  header: ReactNode;
  list: ReactNode;
  preview: ReactNode;
  /** Actions for the selected item; omit for a two-pane queue. */
  panel?: ReactNode;
  listLabel?: string;
  /** Optional full-width content under the panes (secondary lists that aren't queue items). */
  footer?: ReactNode;
}) {
  return (
    <main id="main-content" className="flex min-h-[calc(100vh-112px)] flex-1 flex-col">
      <div className="border-b border-line bg-white px-7 py-[18px] dark:border-gray-700 dark:bg-gray-800">{header}</div>
      <div className={`grid flex-1 grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] ${panel ? "xl:grid-cols-[340px_minmax(0,1fr)_380px]" : ""}`}>
        <section aria-label={listLabel} className="border-r border-line bg-white dark:border-gray-700 dark:bg-gray-800">
          {list}
        </section>
        <section aria-label="Selected item" className="flex min-w-0 flex-col gap-3.5 px-6 py-[22px]">
          {preview}
        </section>
        {panel && (
          <section aria-label="Actions" className="flex flex-col gap-[18px] border-l border-line bg-white px-[22px] py-[22px] dark:border-gray-700 dark:bg-gray-800 lg:col-span-2 xl:col-span-1">
            {panel}
          </section>
        )}
      </div>
      {footer && <div className="border-t border-line bg-paper px-7 py-6 dark:border-gray-700 dark:bg-gray-900">{footer}</div>}
    </main>
  );
}

/** A queue row: tinted when selected; name + wait on the first line, task, chips. */
export const queueRowClass = (selected: boolean) =>
  `flex w-full flex-col gap-1.5 border-b border-[#F3F0EA] px-4 py-3.5 text-left dark:border-gray-700 ${
    // On the tinted selected row ink-3 drops below 4.5:1, so its tertiary text steps up to ink-2.
    selected ? "bg-[var(--role-pill,#F3F1EC)] dark:bg-gray-700 [&_.text-ink-3]:text-ink-2" : "hover:bg-paper dark:hover:bg-gray-700"
  }`;
