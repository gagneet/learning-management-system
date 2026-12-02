// @featuretrace:tutor-students — A small diverging bar: average level minus age, red ≤ −1, orange < 0, green ≥ 0, with the signed value.
// Layer: frontend
// Related: components/charts/scale.ts (diverging, gapTone, signed), components/charts/DivergingBars.tsx
// Tests: tests/api/tutor-students.test.ts
import { diverging, gapTone, signed } from "@/components/charts/scale";

const words = (gap: number) => (Math.abs(gap) < 0.05 ? "at level for age" : `${Math.abs(gap).toFixed(1).replace(/\.0$/, "")} years ${gap < 0 ? "behind" : "ahead"}`);

export function LevelGapBar({ gap, limit = 3 }: { gap: number | null; limit?: number }) {
  if (gap === null) return <span className="text-xs text-ink-2 dark:text-gray-300">No level yet</span>;
  const g = diverging(gap, limit);
  const c = gapTone(gap);
  return (
    <span role="img" aria-label={`Level gap: ${words(gap)}`} className="flex items-center gap-2">
      <span className="relative h-3 w-24 shrink-0 rounded bg-paper dark:bg-gray-900" aria-hidden="true">
        <span className="absolute -bottom-0.5 -top-0.5 left-1/2 w-px bg-line-hover dark:bg-gray-500" />
        <span className="absolute top-0.5 h-2 rounded-sm" style={{ left: `${g.left}%`, width: `${Math.max(g.width, 1)}%`, background: c }} />
      </span>
      {/* The number stays ink: orange text on white is under 4.5:1; the bar carries the colour. */}
      <span className="font-mono text-xs text-ink dark:text-gray-100" aria-hidden="true">
        {signed(gap)} yrs
      </span>
    </span>
  );
}
