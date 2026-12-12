// @featuretrace:charts — Horizontal stacked bars: 100 % (progress vs level by year) or absolute (revenue + hatched outstanding), legend above.
// Layer: frontend
// Related: components/charts/scale.ts (stackPercents, niceMax)
import type { ReactNode } from "react";
import { readableOn } from "@/lib/design/tokens";
import { ChartFrame } from "./ChartFrame";
import { niceMax, pct, stackPercents } from "./scale";

export interface StackSeries {
  key: string;
  label: string;
  color: string;
  /** Second colour → diagonal hatch (e.g. outstanding fees). */
  hatch?: string;
}

export interface StackRow {
  label: string;
  values: Record<string, number>;
  /** Short text at the end of a horizontal row (e.g. the number of students). */
  aside?: string;
  /** Too few students to read as a share: the bar is greyed out (R2-2). */
  dim?: boolean;
}

const fill = (s: StackSeries) =>
  s.hatch ? `repeating-linear-gradient(135deg, ${s.color} 0 4px, ${s.hatch} 4px 8px)` : s.color;

export function StackedBars({
  title, note, action, series, rows, mode = "percent", format = String, orientation = "horizontal", height = 200, inlineLabels = true,
}: {
  title: ReactNode;
  note?: ReactNode;
  action?: ReactNode;
  series: StackSeries[];
  rows: StackRow[];
  mode?: "percent" | "absolute";
  format?: (v: number) => string;
  /** vertical: monthly columns (revenue). */
  orientation?: "horizontal" | "vertical";
  height?: number;
  /** Percent labels inside wide horizontal segments (ink or white, whichever reads on the series colour). */
  inlineLabels?: boolean;
}) {
  const totals = rows.map((r) => series.reduce((a, s) => a + (r.values[s.key] ?? 0), 0));
  const top = niceMax(Math.max(0, ...totals));
  const cells = rows.map((r) =>
    mode === "percent" ? stackPercents(series.map((s) => r.values[s.key] ?? 0)) : series.map((s) => pct(r.values[s.key] ?? 0, top)),
  );
  const table = {
    columns: ["", ...series.map((s) => s.label)],
    rows: rows.map((r, i) => [r.label, ...series.map((s, j) => (mode === "percent" ? `${cells[i][j]}%` : format(r.values[s.key] ?? 0)))]),
  };
  const legend = (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2 dark:text-gray-300">
      {series.map((s) => (
        <span key={s.key} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: fill(s) }} />
          {s.label}
        </span>
      ))}
    </div>
  );

  if (orientation === "vertical") {
    return (
      <ChartFrame title={title} note={note} action={action} table={table}>
        {legend}
        <div className="relative mt-3 flex items-end gap-1 border-b sm:gap-3 border-line pl-9 dark:border-gray-600" style={{ height }}>
          <span className="absolute bottom-0 left-0 font-mono text-[10px] text-ink-3 dark:text-gray-400">0</span>
          <span className="absolute left-0 top-0 font-mono text-[10px] text-ink-3 dark:text-gray-400">{format(top)}</span>
          {rows.map((r, i) => (
            <div key={r.label} className="flex h-full min-w-0 flex-1 flex-col-reverse items-center">
              {series.map((s, j) => (
                <span key={s.key} className="w-full max-w-[34px] first:rounded-b-none last:rounded-t-[5px]" style={{ height: `${cells[i][j]}%`, background: fill(s) }} />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex gap-1 pl-9 sm:gap-3">
          {rows.map((r) => (
            <span key={r.label} className="min-w-0 flex-1 text-center text-[10px] text-ink-3 sm:text-[11px] dark:text-gray-400">{r.label}</span>
          ))}
        </div>
      </ChartFrame>
    );
  }

  const asides = rows.some((r) => r.aside !== undefined);
  return (
    <ChartFrame title={title} note={note} action={action} table={table}>
      {legend}
      <div className="mt-3 flex flex-col gap-2.5">
        {rows.map((r, i) => (
          <div key={r.label} className={`grid ${asides ? "grid-cols-[72px_minmax(0,1fr)_36px]" : "grid-cols-[72px_minmax(0,1fr)]"} items-center gap-3 text-[13px]`}>
            <span className="truncate text-ink dark:text-gray-100">
              {r.label}
              {r.dim && <span className="sr-only"> (small group)</span>}
            </span>
            <div className={`flex h-5 overflow-hidden rounded-md bg-subtle dark:bg-gray-700 ${r.dim ? "opacity-40" : ""}`} title={r.dim ? "small group" : undefined}>
              {series.map((s, j) =>
                cells[i][j] > 0 ? (
                  <span
                    key={s.key}
                    className="flex items-center justify-center font-mono text-[10px]"
                    style={{ width: `${cells[i][j]}%`, background: fill(s), color: s.hatch ? readableOn(s.color, s.hatch) : readableOn(s.color) }}
                  >
                    {inlineLabels && mode === "percent" && cells[i][j] >= 12 ? `${cells[i][j]}%` : ""}
                  </span>
                ) : null,
              )}
            </div>
            {asides && <span className="text-right font-mono text-xs text-ink-3 dark:text-gray-400">{r.aside}</span>}
          </div>
        ))}
      </div>
    </ChartFrame>
  );
}
