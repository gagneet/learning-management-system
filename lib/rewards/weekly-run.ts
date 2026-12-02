// @featuretrace:rewards — Weekly run (ages 9+): weeks with a session attended, where a catch-up repairs a missed week and quiet weeks only pause.
// Layer: domain
// Data flow: AttendanceRecord (+ CatchUpPackage COMPLETED) per week → weeklyRun → student home "Weekly run"
// Related: lib/rewards/load.ts
// Tests: tests/api/rewards-mastery.test.ts
// No daily or login streaks, never "streak lost" (research rule 17).

export interface WeekAttendance {
  /** Sessions attended (PRESENT/LATE). */
  attended: number;
  /** Absences. */
  absent: number;
  /** Absences whose catch-up is COMPLETED. */
  repaired: number;
}

export type RunWeek = "kept" | "fixed" | "missed" | "paused";

/** Oldest week first. `length` = consecutive kept/fixed weeks ending now, skipping paused weeks. */
export function weeklyRun(weeks: WeekAttendance[]): { weeks: RunWeek[]; length: number } {
  const out: RunWeek[] = weeks.map((w) => {
    if (w.attended > 0) return "kept";
    if (w.absent === 0) return "paused";
    return w.repaired >= w.absent ? "fixed" : "missed";
  });
  let length = 0;
  for (let i = out.length - 1; i >= 0; i--) {
    if (out[i] === "paused") continue;
    if (out[i] === "missed") break;
    length += 1;
  }
  return { weeks: out, length };
}

/** Monday 00:00 UTC of the week containing `d`. */
export function weekStart(d: Date): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x;
}
