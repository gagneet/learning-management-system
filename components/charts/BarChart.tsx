// @featuretrace:charts — Vertical bars with value labels, an optional reference line (e.g. ideal ≤ 6) and per-bar colour.
// Layer: frontend
// Related: components/charts/scale.ts, components/charts/ChartFrame.tsx
import type { ReactNode } from "react";
import { ChartFrame } from "./ChartFrame";
import { niceMax, pct } from "./scale";

export interface Bar {
  label: string;
  value: number;
  color?: string;
}

export function BarChart({
  title, note, action, data, reference, color = "#2F62B8", colorFor, height = 200, valueLabel = "Value", max, format = String,
}: {
  title: ReactNode;
  note?: ReactNode;
  action?: ReactNode;
  data: Bar[];
  /** Dashed green line with its label ("ideal ≤ 6"). */
  reference?: { value: number; label: string; color?: string };
  color?: string;
  colorFor?: (b: Bar) => string;
  height?: number;
  valueLabel?: string;
  max?: number;
  format?: (v: number) => string;
}) {
  const table = { columns: ["", valueLabel], rows: data.map((d) => [d.label, format(d.value)]) };
  // R2-2: one category is a figure, not a chart with one bar.
  if (data.length === 1 && !reference) {
    return (
      <ChartFrame title={title} note={note} action={action} table={table}>
        <p className="flex items-baseline gap-2 py-2">
          <span className="text-[26px] font-semibold leading-tight text-ink dark:text-white">{format(data[0].value)}</span>
          <span className="text-sm text-ink-2 dark:text-gray-300">{data[0].label}</span>
        </p>
      </ChartFrame>
    );
  }
  const top = max ?? niceMax(Math.max(0, ...data.map((d) => d.value), reference?.value ?? 0));
  const refColor = reference?.color ?? "#2E7D4F";
  return (
    <ChartFrame title={title} note={note} action={action} table={table}>
      <div className="relative flex items-end gap-2.5 border-b border-line pl-7 dark:border-gray-600" style={{ height }}>
        {reference && (
          <>
            <span className="absolute left-7 right-0 border-t-[1.5px] border-dashed" style={{ bottom: `${pct(reference.value, top)}%`, borderColor: refColor }} />
            <span className="absolute right-0 -translate-y-full pb-0.5 text-[11px] dark:!text-green-300" style={{ bottom: `${pct(reference.value, top)}%`, color: refColor }}>
              {reference.label}
            </span>
          </>
        )}
        <span className="absolute bottom-0 left-0 font-mono text-[10px] text-ink-3 dark:text-gray-400">0</span>
        <span className="absolute left-0 top-0 font-mono text-[10px] text-ink-3 dark:text-gray-400">{format(top)}</span>
        {data.map((d, i) => (
          <div key={`${d.label}-${i}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span className="whitespace-nowrap font-mono text-[10px] text-ink-2 sm:text-[11px] dark:text-gray-300">{format(d.value)}</span>
            <span className="w-full max-w-[26px] rounded-t-[5px]" style={{ height: `${pct(d.value, top)}%`, background: colorFor?.(d) ?? d.color ?? color }} />
          </div>
        ))}
      </div>
      <div className="flex gap-2.5 pl-7">
        {data.map((d, i) => (
          <span key={`${d.label}-${i}`} className="min-w-0 flex-1 truncate text-center text-[11px] text-ink-3 dark:text-gray-400">
            {d.label}
          </span>
        ))}
      </div>
    </ChartFrame>
  );
}
