// @featuretrace:charts — Chart card: the question as the title, a note, the picture (aria-hidden), and the same data as a table for screen readers.
// Layer: frontend
// Related: components/charts/BarChart.tsx, DivergingBars.tsx, StackedBars.tsx, LineChart.tsx
import type { ReactNode } from "react";

export interface DataTable {
  columns: string[];
  rows: (string | number)[][];
}

export function ChartFrame({
  title, note, action, table, children, bare = false, headingLevel = "h2",
}: {
  title: ReactNode;
  note?: ReactNode;
  action?: ReactNode;
  table: DataTable;
  children: ReactNode;
  /** Without the card surface (when it sits inside another card). */
  bare?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const H = headingLevel;
  return (
    <figure className={`m-0 flex flex-col gap-4 ${bare ? "" : "rounded-card border border-line bg-white px-[22px] py-5 dark:border-gray-700 dark:bg-gray-800"}`}>
      <figcaption className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <H className="text-base font-semibold text-ink dark:text-white">{title}</H>
        {note && <span className="text-xs text-ink-3 dark:text-gray-400">{note}</span>}
        {action && <span className="ml-auto text-[13px]">{action}</span>}
      </figcaption>
      <div aria-hidden="true">{children}</div>
      {/* A table ignores width: 1px, so a wide one widens the page at 320 px; the wrapper clips it (AUD-wcag-2). */}
      <div className="sr-only">
      <table>
        <thead>
          <tr>{table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={i}>{r.map((v, j) => (j === 0 ? <th key={j} scope="row">{v}</th> : <td key={j}>{v}</td>))}</tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  );
}
