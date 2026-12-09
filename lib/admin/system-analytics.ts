// @featuretrace:p7-admin — System analytics (R2-12): measures of this product by centre: active students, sessions delivered,
// attendance, lessons marked and time to mark. A super admin sees every centre unless they pick one.
// Layer: domain
// Data flow: role + ?centre= → analyticsScope; Prisma rows (centre-scoped) → measureRows → app/admin/analytics/page.tsx
// Related: lib/supervisor-analytics.ts (attendanceRate, METRIC_HINT), lib/marking/queue.ts (median), docs/metrics.md
// Tests: tests/api/admin-screens.test.ts
import { attendanceRate } from "@/lib/supervisor-analytics";
import { median } from "@/lib/marking/queue";

export interface AnalyticsScope {
  /** null = every centre. */
  centreIds: string[] | null;
  /** The centre shown, or null for all. */
  picked: string | null;
  label: string;
}

/** SUPER_ADMIN: all centres, or the one picked in ?centre= (an unknown id is ignored). Everyone else: their own centre. */
export function analyticsScope(role: string, ownCentreId: string, requested: string | undefined, centres: { id: string; name: string }[]): AnalyticsScope {
  const id = role === "SUPER_ADMIN" ? requested : ownCentreId;
  const centre = centres.find((c) => c.id === id);
  if (!centre) return role === "SUPER_ADMIN" ? { centreIds: null, picked: null, label: "All centres" } : { centreIds: [ownCentreId], picked: ownCentreId, label: "Your centre" };
  return { centreIds: [centre.id], picked: centre.id, label: centre.name };
}

export interface MeasureInput {
  /** Distinct (centre, student) bookings in the period. */
  enrolments: { centreId: string; studentId: string }[];
  /** Completed sessions in the period. */
  delivered: { centreId: string }[];
  attendance: { centreId: string; status: string }[];
  /** Level lessons marked in the period (any score). */
  marked: { centreId: string; completedAt: Date | null; gradedAt: Date | null }[];
}

export interface MeasureRow {
  id: string;
  name: string;
  activeStudents: number;
  sessionsDelivered: number;
  /** Present + late ÷ marked, %; null with nothing marked. */
  attendance: number | null;
  lessonsMarked: number;
  /** Median hours from hand-in to mark; null when none had a hand-in time. */
  hoursToMark: number | null;
}

const HOUR = 3_600_000;

function measure(id: string, name: string, d: MeasureInput, keep: (centreId: string) => boolean): MeasureRow {
  const marked = d.marked.filter((x) => keep(x.centreId));
  const rate = attendanceRate(d.attendance.filter((x) => keep(x.centreId)).map((x) => x.status));
  return {
    id,
    name,
    activeStudents: new Set(d.enrolments.filter((x) => keep(x.centreId)).map((x) => x.studentId)).size,
    sessionsDelivered: d.delivered.filter((x) => keep(x.centreId)).length,
    attendance: rate === null ? null : Math.round(rate),
    lessonsMarked: marked.length,
    hoursToMark: median(
      marked.flatMap((x) => (x.completedAt && x.gradedAt ? [Math.max(0, (x.gradedAt.getTime() - x.completedAt.getTime()) / HOUR)] : [])),
    ),
  };
}

/** One row per centre (in the given order) and the total over all of them. */
export function measureRows(centres: { id: string; name: string }[], d: MeasureInput): { rows: MeasureRow[]; total: MeasureRow } {
  const ids = new Set(centres.map((c) => c.id));
  return {
    rows: centres.map((c) => measure(c.id, c.name, d, (id) => id === c.id)),
    total: measure("all", "All centres", d, (id) => ids.has(id)),
  };
}

/** "6 h", "2.5 d", or "—". */
export function hoursLabel(h: number | null): string {
  if (h === null) return "—";
  return h < 48 ? `${Math.round(h)} h` : `${(h / 24).toFixed(1)} d`;
}
