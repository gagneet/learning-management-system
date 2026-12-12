// @featuretrace:assessment-analytics — Progress vs level grouped by subject or tutor (each placement counts once), for template G charts.
// Layer: domain
// Related: lib/supervisor-analytics.ts (progressByYear: the per-student, per-year version)
//          app/dashboard/supervisor/assessment-analytics/page.tsx
// Tests: tests/api/assessment-analytics.test.ts
import { gapBucket, type GapBucket } from "@/components/charts/scale";
import { levelGap, type ProgressRow } from "@/lib/supervisor-analytics";
import { SUBJECT_LABEL } from "@/lib/subjects";
import { decimalAge } from "@/lib/profile-rules";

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
  timeZone: string,
  subject?: string | null,
): number | null {
  const ps = subject ? placements.filter((p) => p.subject === subject) : placements;
  const age = decimalAge(dob, now, timeZone);
  if (age === null || ps.length === 0) return null;
  return Math.round((ps.reduce((a, p) => a + levelGap(age, p.currentAge.ageYear, p.currentAge.ageMonth), 0) / ps.length) * 10) / 10;
}

/**
 * R2-14: a class's level gap for one student. A class in a levelled subject (English, Maths…) reads that subject only;
 * a course class ("Computer science") has no level gap ("n/a"); a class with no subject averages every placement.
 */
export function classSubjectGap(
  classSubject: string | null,
  dob: Date | null,
  placements: { subject: string; currentAge: { ageYear: number; ageMonth: number } }[],
  now: Date,
  timeZone: string,
): { levelled: boolean; gap: number | null } {
  if (!classSubject) return { levelled: true, gap: studentGap(dob, placements, now, timeZone) };
  const key = classSubject.trim().toUpperCase() === "MATHS" ? "MATHEMATICS" : classSubject.trim().toUpperCase();
  if (!(key in SUBJECT_LABEL)) return { levelled: false, gap: null };
  return { levelled: true, gap: studentGap(dob, placements, now, timeZone, key) };
}

/** Gap bucket counts (nulls skipped), for one class's distribution bar. */
export function gapCounts(gaps: (number | null)[]): Record<GapBucket, number> {
  const out: Record<GapBucket, number> = { behind2: 0, behind1: 0, within: 0, ahead: 0 };
  for (const g of gaps) if (g !== null) out[gapBucket(g)] += 1;
  return out;
}
