// @featuretrace:assessor-turnaround — Marking turnaround: median hours from hand-in to release and 48 h SLA breaches, centre and mine, by week.
// Layer: domain
// Data flow: WorkMark (RELEASED, last 8 weeks) → turnaroundSummary → app/dashboard/assessor/turnaround/page.tsx (template G)
// Related: lib/marking/queue.ts (SLA_HOURS, median), lib/marking/load.ts (loadReleasedMarks)
// Tests: tests/api/p7-admin-pages.test.ts
import { formatInZone } from "@/lib/academic/timezone";
import { median, SLA_HOURS } from "./queue";

export interface ReleasedMark {
  submittedAt: Date | null;
  releasedAt: Date | null;
  markerId: string;
}

export interface TurnaroundWeek {
  /** Monday, "30 Nov". */
  label: string;
  released: number;
  medianHours: number | null;
  breaches: number;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
export const TURNAROUND_WINDOW_DAYS = 30;
export const TURNAROUND_WEEKS = 8;

const mondayUtc = (d: Date) => {
  const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return t - ((new Date(t).getUTCDay() + 6) % 7) * DAY;
};
const dayLabel = (t: number) => formatInZone(new Date(t), "UTC", "dayMonth");

function stats(rows: { hours: number }[]) {
  return { released: rows.length, medianHours: median(rows.map((r) => r.hours)), breaches: rows.filter((r) => r.hours > SLA_HOURS).length };
}

export function turnaroundSummary(marks: ReleasedMark[], markerId: string, now: Date = new Date()) {
  const rows = marks
    .filter((m): m is ReleasedMark & { submittedAt: Date; releasedAt: Date } => m.submittedAt !== null && m.releasedAt !== null)
    .map((m) => ({ releasedAt: m.releasedAt, mine: m.markerId === markerId, hours: (m.releasedAt.getTime() - m.submittedAt.getTime()) / HOUR }));
  const since = now.getTime() - TURNAROUND_WINDOW_DAYS * DAY;
  const recent = rows.filter((r) => r.releasedAt.getTime() >= since);
  const thisMonday = mondayUtc(now);
  const weeks: TurnaroundWeek[] = Array.from({ length: TURNAROUND_WEEKS }, (_, i) => {
    const start = thisMonday - (TURNAROUND_WEEKS - 1 - i) * 7 * DAY;
    const inWeek = rows.filter((r) => r.releasedAt.getTime() >= start && r.releasedAt.getTime() < start + 7 * DAY);
    return { label: dayLabel(start), ...stats(inWeek) };
  });
  return { ...stats(recent), mine: stats(recent.filter((r) => r.mine)), weeks };
}

export type TurnaroundSummary = ReturnType<typeof turnaroundSummary>;
