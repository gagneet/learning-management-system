// @featuretrace:assessment-analytics — Progress vs level grouped by subject or tutor (each placement counts once), for template G charts.
// Layer: domain
// Related: lib/supervisor-analytics.ts (progressByYear: the per-student, per-year version)
//          app/dashboard/supervisor/assessment-analytics/page.tsx
// Tests: tests/api/assessment-analytics.test.ts
import { gapBucket, type GapBucket } from "@/components/charts/scale";
import { chronoAge, levelGap, type ProgressRow } from "@/lib/supervisor-analytics";

/** One row per group with each gap bucket counted; placements with no gap (no date of birth) are left out. Largest groups first. */
export function progressByGroup(items: { group: string; gap: number | null }[], limit = 8): ProgressRow[] {
  const rows = new Map<string, ProgressRow>();
  for (const it of items) {
    if (it.gap === null) continue;
    const row = rows.get(it.group) ?? { label: it.group, values: { behind2: 0, behind1: 0, within: 0, ahead: 0 }, n: 0 };
    row.values[gapBucket(it.gap)] += 1;
    row.n += 1;
    rows.set(it.group, row);
  }
  return [...rows.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).slice(0, limit);
}

const WEEK = 7 * 24 * 60 * 60 * 1000;

/** How many dates fall in each of the last `weeks` rolling 7-day windows ending at `now`, oldest window first. */
export function weeklyCounts(dates: Date[], now: Date, weeks = 8): number[] {
  const out = Array.from({ length: weeks }, () => 0);
  for (const d of dates) {
    const age = now.getTime() - d.getTime();
    if (age < 0) continue;
    const i = Math.floor(age / WEEK);
    if (i < weeks) out[weeks - 1 - i] += 1;
  }
  return out;
}

/** A student's level minus age, averaged over their placements (or one subject's); null without a date of birth or a placement. */
export function studentGap(
  dob: Date | null,
  placements: { subject: string; currentAge: { ageYear: number; ageMonth: number } }[],
  now: Date,
  subject?: string | null,
): number | null {
  const ps = subject ? placements.filter((p) => p.subject === subject) : placements;
  if (!dob || ps.length === 0) return null;
  const age = chronoAge(dob, now);
  return Math.round((ps.reduce((a, p) => a + levelGap(age, p.currentAge.ageYear, p.currentAge.ageMonth), 0) / ps.length) * 10) / 10;
}

/** Gap bucket counts (nulls skipped), for one class's distribution bar. */
export function gapCounts(gaps: (number | null)[]): Record<GapBucket, number> {
  const out: Record<GapBucket, number> = { behind2: 0, behind1: 0, within: 0, ahead: 0 };
  for (const g of gaps) if (g !== null) out[gapBucket(g)] += 1;
  return out;
}
