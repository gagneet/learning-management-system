// @featuretrace:charts — Diverging bars from a centre line (level vs age): red ≤ −1, orange < 0, green ≥ 0, signed labels.
// Layer: frontend
// Related: components/charts/scale.ts (diverging, gapTone, signed)
import type { ReactNode } from "react";
import { ChartFrame } from "./ChartFrame";
import { diverging, gapTone, signed } from "./scale";

export function DivergingBars({
  title, note, action, rows, limit = 2, unit = "yrs", colorFor = gapTone, axis = ["−2 yrs", "at age", "+2 yrs"],
}: {
  title: ReactNode;
  note?: ReactNode;
  action?: ReactNode;
  rows: { label: string; value: number }[];
  limit?: number;
  unit?: string;
  colorFor?: (v: number) => string;
  axis?: [string, string, string];
}) {
  const fmt = (v: number) => `${signed(v)} ${unit}`.trim();
  return (
    <ChartFrame title={title} note={note} action={action} table={{ columns: ["", "Difference"], rows: rows.map((r) => [r.label, fmt(r.value)]) }}>
      <div className="flex flex-col gap-1.5">
        {rows.map((r) => {
          const g = diverging(r.value, limit);
          const c = colorFor(r.value);
          return (
            <div key={r.label} className="grid grid-cols-[minmax(0,120px)_minmax(0,1fr)_54px] items-center gap-3 text-[13px]">
              <span className="truncate text-ink dark:text-gray-100">{r.label}</span>
              <div className="relative h-[18px] rounded bg-paper dark:bg-gray-900">
                <span className="absolute -bottom-[3px] -top-[3px] left-1/2 w-px bg-mute" />
                <span className="absolute top-[3px] h-3 rounded-[3px]" style={{ left: `${g.left}%`, width: `${g.width}%`, background: c }} />
              </div>
              <span className="text-right font-mono text-xs dark:!text-gray-100" style={{ color: c }}>
                {fmt(r.value)}
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex justify-between pl-[132px] pr-[66px] font-mono text-[11px] text-ink-3 dark:text-gray-400">
        {axis.map((a) => <span key={a}>{a}</span>)}
      </div>
    </ChartFrame>
  );
}
