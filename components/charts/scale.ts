// @featuretrace:charts — Pure scale maths for the plain SVG/flex charts: axis tops, linear maps, diverging bars, stacks, seat ticks.
// Layer: domain
// Data flow: page data → these helpers → BarChart / DivergingBars / StackedBars / LineChart / SeatBar
// Related: components/charts/BarChart.tsx
//          components/charts/DivergingBars.tsx
//          components/charts/StackedBars.tsx
//          components/charts/LineChart.tsx
//          components/ui/SeatBar.tsx
// Tests: tests/api/charts-scale.test.ts
import { SERIES, tokens } from "@/lib/design/tokens";

// Tops that split into 4 clean ticks.
const NICE = [1, 1.2, 1.6, 2, 2.5, 4, 5, 6, 8, 10];

/** The smallest readable axis top at or above `max` (7 → 8, 13 → 16, 42 → 50). */
export function niceMax(max: number): number {
  if (!(max > 0)) return 1;
  const mag = 10 ** Math.floor(Math.log10(max));
  const n = NICE.find((s) => s * mag >= max - 1e-9) ?? 10;
  return Number((n * mag).toPrecision(12));
}

/**
 * R2-2: a 0-based axis for `max` with about `n` steps. `whole` (counts) keeps every tick a whole number, so a max of 19
 * gives 0, 5, 10, 15, 20 and a max of 1 gives 0 and 1, never 4.8 or 0.25.
 */
export function axisTicks(max: number, n = 4, whole = false): { top: number; ticks: number[] } {
  const steps = Math.max(1, Math.floor(n));
  const nice = niceMax(max);
  const step = whole ? Math.max(1, Math.ceil(nice / steps)) : nice / steps;
  const top = whole ? Math.max(step, step * Math.ceil(Math.max(0, max) / step)) : nice;
  const count = Math.round(top / step);
  return { top, ticks: Array.from({ length: count + 1 }, (_, i) => Number((i * step).toPrecision(12))) };
}

/** Linear map from a domain to a range. A flat domain maps everything to the start of the range. */
export function linear([d0, d1]: [number, number], [r0, r1]: [number, number]): (v: number) => number {
  const span = d1 - d0;
  return (v) => (span === 0 ? r0 : r0 + ((v - d0) / span) * (r1 - r0));
}

/** `value` as a percentage of `max`, clamped to 0–100. */
export function pct(value: number, max: number): number {
  if (!(max > 0)) return 0;
  return Math.min(100, Math.max(0, (value / max) * 100));
}

/** A bar drawn from the centre line (50 %) towards ±limit; left/width in %. */
export function diverging(value: number, limit: number): { left: number; width: number } {
  if (!(limit > 0)) return { left: 50, width: 0 };
  const v = Math.max(-limit, Math.min(limit, value));
  const width = Math.abs(v / limit) * 50;
  return { left: v < 0 ? 50 - width : 50, width };
}

/** Level vs age (years): red at ≤ −1, orange below 0, green at 0 or more. */
export function gapTone(gap: number): string {
  if (gap <= -1) return "#C2362B";
  if (gap < 0) return tokens.orangeText;
  return tokens.greenText;
}

export type GapBucket = "behind2" | "behind1" | "within" | "ahead";

/** Progress vs level buckets: behind 2+, behind 1–2, within 1, ahead (≥ 1). */
export function gapBucket(gap: number): GapBucket {
  if (gap <= -2) return "behind2";
  if (gap <= -1) return "behind1";
  if (gap < 1) return "within";
  return "ahead";
}

export const GAP_BUCKETS: { key: GapBucket; label: string; color: string }[] = [
  { key: "behind2", label: "Behind 2+ yrs", color: SERIES.behind2 },
  { key: "behind1", label: "Behind 1–2 yrs", color: SERIES.behind1 },
  { key: "within", label: "Within 1 yr", color: SERIES.within },
  { key: "ahead", label: "Ahead", color: SERIES.ahead },
];

/** Whole percentages that add up to exactly 100 (largest remainder). All zeros → all zeros. */
export function stackPercents(values: number[]): number[] {
  const total = values.reduce((a, b) => a + Math.max(0, b), 0);
  if (total === 0) return values.map(() => 0);
  const raw = values.map((v) => (Math.max(0, v) / total) * 100);
  const out = raw.map(Math.floor);
  let left = 100 - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, rem: r - Math.floor(r) })).sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    out[i] += 1;
    left -= 1;
  }
  return out;
}

/** One tick per student; ticks past the recommended group size are "over". */
export function seatTicks(count: number, recommended = 6): ("ok" | "over")[] {
  return Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => (i < recommended ? "ok" : "over"));
}

/** SVG path through points; null breaks the line. */
export function linePath(points: ([number, number] | null)[]): string {
  let d = "";
  let pen = false;
  for (const p of points) {
    if (!p) {
      pen = false;
      continue;
    }
    const [x, y] = p.map((n) => Math.round(n * 100) / 100);
    d += `${pen ? "L" : "M"}${x} ${y}`;
    pen = true;
  }
  return d;
}

/** "+0.5", "−1.2" (true minus sign), "0". */
export const signed = (v: number, digits = 1): string => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(digits).replace(/\.0+$/, "");
