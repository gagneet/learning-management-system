// @featuretrace:charts — SVG line chart: one path per series, dashed reference series (e.g. expected for year), y ticks, x labels.
// Layer: frontend
// Related: components/charts/scale.ts (linear, linePath, niceMax)
import type { ReactNode } from "react";
import { ChartFrame } from "./ChartFrame";
import { linear, linePath } from "./scale";

export interface LineSeries {
  label: string;
  color: string;
  values: (number | null)[];
  dashed?: boolean;
}

const W = 560;
const H = 220;
const PAD = { l: 34, r: 12, t: 12, b: 24 };

export function LineChart({
  title, note, action, xLabels, series, min, max, format = (v: number) => String(v), ticks = 4, bare = false, headingLevel = "h2",
}: {
  title: ReactNode;
  note?: ReactNode;
  action?: ReactNode;
  xLabels: string[];
  series: LineSeries[];
  min?: number;
  max?: number;
  format?: (v: number) => string;
  ticks?: number;
  /** Without the card surface (inside another card). */
  bare?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const lo = min ?? Math.floor(Math.min(...(all.length ? all : [0])));
  const hi = max ?? Math.ceil(Math.max(...(all.length ? all : [1])));
  const x = linear([0, Math.max(1, xLabels.length - 1)], [PAD.l, W - PAD.r]);
  const y = linear([lo, hi === lo ? lo + 1 : hi], [H - PAD.b, PAD.t]);
  const n = Math.max(1, Math.floor(ticks)); // ticks < 1 would divide by zero
  const tickVals = Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
  const table = {
    columns: ["", ...series.map((s) => s.label)],
    rows: xLabels.map((l, i) => [l, ...series.map((s) => (s.values[i] === null || s.values[i] === undefined ? "—" : format(s.values[i] as number)))]),
  };
  return (
    <ChartFrame title={title} note={note} action={action} table={table} bare={bare} headingLevel={headingLevel}>
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2 dark:text-gray-300">
        {series.map((s) => (
          <span key={s.label} className="flex items-center gap-1.5">
            <svg width="18" height="6" aria-hidden="true">
              <line x1="0" y1="3" x2="18" y2="3" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dashed ? "4 3" : undefined} />
            </svg>
            {s.label}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="presentation">
        {tickVals.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="#F0ECE4" />
            <text x={PAD.l - 6} y={y(t) + 3} textAnchor="end" className="fill-ink-3 font-mono" fontSize="10">
              {format(Math.round(t * 10) / 10)}
            </text>
          </g>
        ))}
        {xLabels.map((l, i) => (
          <text key={`${l}-${i}`} x={x(i)} y={H - 6} textAnchor="middle" className="fill-ink-3" fontSize="11">
            {l}
          </text>
        ))}
        {series.map((s) => (
          <g key={s.label}>
            <path
              d={linePath(s.values.map((v, i) => (v === null ? null : [x(i), y(v)])))}
              fill="none"
              stroke={s.color}
              strokeWidth={s.dashed ? 1.75 : 2.5}
              strokeDasharray={s.dashed ? "5 4" : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {!s.dashed &&
              s.values.map((v, i) => (v === null ? null : <circle key={i} cx={x(i)} cy={y(v)} r="3.5" fill="#fff" stroke={s.color} strokeWidth="2" />))}
          </g>
        ))}
      </svg>
    </ChartFrame>
  );
}
