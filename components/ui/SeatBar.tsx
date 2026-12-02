// @featuretrace:ui-primitives — Seat bar: one 6×12 tick per student, ticks past the recommended 6 in amber; the words say the same.
// Layer: frontend
// Related: components/charts/scale.ts (seatTicks)
// Tests: tests/api/ui-primitives.test.ts
import { seatTicks } from "@/components/charts/scale";

export function SeatBar({ count, recommended = 6, color = "#2F62B8" }: { count: number; recommended?: number; color?: string }) {
  const ticks = seatTicks(count, recommended);
  const over = ticks.filter((t) => t === "over").length;
  const words = `${count} student${count === 1 ? "" : "s"}${over ? `, ${over} above the recommended ${recommended}` : ""}`;
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={words}>
      {ticks.map((t, i) => (
        <span key={i} data-tick={t} className="h-3 w-1.5 rounded-sm" style={{ background: t === "over" ? "#E3A26B" : color }} />
      ))}
    </span>
  );
}
