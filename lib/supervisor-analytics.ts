// @featuretrace:supervisor-analytics — Pure shaping for the centre overview: period ranges, KPI deltas, chart rows, backlog, at-risk merge.
// Layer: domain
// Data flow: app/dashboard/supervisor/page.tsx (Prisma rows) → these helpers → SupervisorAnalyticsView props (global)
// Related: app/dashboard/supervisor/page.tsx
//          app/dashboard/supervisor/SupervisorAnalyticsView.tsx
//          components/charts/scale.ts (gapBucket, GAP_BUCKETS)
// Tests: tests/api/supervisor-analytics.test.ts
import { zonedParts, zonedTimeToUtc } from "@/lib/academic/timezone";
import { gapBucket, type GapBucket } from "@/components/charts/scale";
import { dateKeyInZone, expectedSchoolYear, termEnd, termStart, termsFor } from "@/lib/academic/school-terms";

export type Period = "week" | "term" | "year";

export const PERIODS: { value: Period; label: string }[] = [
  { value: "week", label: "Week" },
  { value: "term", label: "Term" },
  { value: "year", label: "Year" },
];

/** `?period=` → a known period; anything else is the default (term). */
export function parsePeriod(raw: unknown): Period {
  return raw === "week" || raw === "year" || raw === "term" ? raw : "term";
}

export interface Range {
  start: Date;
  end: Date;
}

export interface PeriodRanges {
  /** Start of the period → now. */
  current: Range;
  /** The same elapsed time into the previous period, so partial periods compare fairly. */
  previous: Range;
  /** "Term 4 2026", "Week of 30 Nov", "2026". */
  label: string;
  /** "vs Term 3", "vs last week", "vs 2025". */
  vsLabel: string;
  /** "this term" ("last term" in the holidays) / "this week" / "this year" (KPI labels). */
  thisLabel: string;
  /** R2-4: the term comes from the built-in NSW dates because the centre set none ("(default NSW dates)"). */
  defaultTerms: boolean;
}

const DAY = 24 * 60 * 60 * 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Monday 00:00 (centre time) of the week containing `now`, as calendar parts. */
function mondayParts(now: Date, tz: string): { year: number; month: number; day: number } {
  const p = zonedParts(now, tz);
  const weekday = new Date(Date.UTC(p.year, p.month, p.day)).getUTCDay(); // 0 = Sunday
  const back = (weekday + 6) % 7;
  const d = new Date(Date.UTC(p.year, p.month, p.day - back));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() };
}

/**
 * Date ranges for the period switch, in the centre's timezone. A term is the centre's school term (R2-4,
 * Center.settings.terms, default NSW dates): the current one, or in the holidays the most recent one, against the previous term.
 */
export function periodRanges(period: Period, now: Date, tz: string, centreSettings: unknown): PeriodRanges {
  const p = zonedParts(now, tz);
  let start: Date;
  let end = now;
  let prevStart: Date;
  let prevCap: Date;
  let label: string;
  let vsLabel: string;
  let thisLabel: string;
  let defaultTerms = false;
  if (period === "week") {
    const m = mondayParts(now, tz);
    start = zonedTimeToUtc(m.year, m.month, m.day, 0, 0, tz);
    prevStart = zonedTimeToUtc(m.year, m.month, m.day - 7, 0, 0, tz);
    prevCap = start;
    label = `Week of ${m.day} ${MONTHS[m.month]}`;
    vsLabel = "vs last week";
    thisLabel = "this week";
  } else if (period === "year") {
    start = zonedTimeToUtc(p.year, 0, 1, 0, 0, tz);
    prevStart = zonedTimeToUtc(p.year - 1, 0, 1, 0, 0, tz);
    prevCap = start;
    label = String(p.year);
    vsLabel = `vs ${p.year - 1}`;
    thisLabel = "this year";
  } else {
    const before = termsFor(centreSettings, p.year - 1);
    const current = termsFor(centreSettings, p.year);
    const all = [...before.terms.map((t) => ({ t, year: p.year - 1 })), ...current.terms.map((t) => ({ t, year: p.year }))];
    const today = dateKeyInZone(now, tz);
    // Terms are never empty (defaults), and last year's Term 4 always starts before today.
    const i = all.map((x) => x.t.start <= today).lastIndexOf(true);
    const cur = all[i];
    const prev = all[i - 1] ?? cur;
    start = termStart(cur.t, tz);
    const curEnd = termEnd(cur.t, tz);
    if (curEnd < now) end = curEnd;
    prevStart = termStart(prev.t, tz);
    prevCap = termEnd(prev.t, tz);
    label = `Term ${cur.t.term} ${cur.year}`;
    vsLabel = `vs Term ${prev.t.term}`;
    thisLabel = end === now ? "this term" : "last term";
    defaultTerms = (cur.year === p.year ? current : before).isDefault;
  }
  const elapsed = Math.max(0, end.getTime() - start.getTime());
  const prevEnd = new Date(Math.min(prevCap.getTime(), prevStart.getTime() + elapsed));
  return { current: { start, end }, previous: { start: prevStart, end: prevEnd }, label, vsLabel, thisLabel, defaultTerms };
}

export interface Bucket extends Range {
  label: string;
}

/** Revenue chart columns: 6 weeks (week), 6 months (term) or 12 months (year), oldest first, ending with the current one. */
export function revenueBuckets(period: Period, now: Date, tz: string): Bucket[] {
  if (period === "week") {
    const m = mondayParts(now, tz);
    return Array.from({ length: 6 }, (_, i) => {
      const off = (i - 5) * 7;
      const s = new Date(Date.UTC(m.year, m.month, m.day + off));
      return {
        label: `${s.getUTCDate()} ${MONTHS[s.getUTCMonth()]}`,
        start: zonedTimeToUtc(m.year, m.month, m.day + off, 0, 0, tz),
        end: zonedTimeToUtc(m.year, m.month, m.day + off + 7, 0, 0, tz),
      };
    });
  }
  const p = zonedParts(now, tz);
  const n = period === "year" ? 12 : 6;
  return Array.from({ length: n }, (_, i) => {
    const month = p.month - (n - 1) + i;
    const label = MONTHS[((month % 12) + 12) % 12];
    return { label, start: zonedTimeToUtc(p.year, month, 1, 0, 0, tz), end: zonedTimeToUtc(p.year, month + 1, 1, 0, 0, tz) };
  });
}

/** Sums amounts into buckets by date. `clamp` puts dates before the first / after the last bucket into the edge buckets. */
export function sumIntoBuckets(buckets: Range[], items: { at: Date; amount: number }[], clamp = false): number[] {
  const out = buckets.map(() => 0);
  if (buckets.length === 0) return out;
  for (const it of items) {
    const t = it.at.getTime();
    let i = buckets.findIndex((b) => t >= b.start.getTime() && t < b.end.getTime());
    if (i === -1 && clamp) i = t < buckets[0].start.getTime() ? 0 : buckets.length - 1;
    if (i >= 0) out[i] += it.amount;
  }
  return out.map((v) => Math.round(v * 100) / 100);
}

/** Whole years of age as a decimal (365.25-day years). */
export function chronoAge(dob: Date, now: Date): number {
  return (now.getTime() - dob.getTime()) / (365.25 * DAY);
}

/** Level minus age in years (the same formula as the assessment analytics page). */
export function levelGap(age: number, ageYear: number, ageMonth: number): number {
  return Math.round((ageYear + ageMonth / 12 - age) * 10) / 10;
}

export const YEAR_GROUPS: { label: string; lo: number; hi: number }[] = [
  { label: "F–Year 2", lo: 0, hi: 2 },
  { label: "Year 3–4", lo: 3, hi: 4 },
  { label: "Year 5–6", lo: 5, hi: 6 },
  { label: "Year 7–8", lo: 7, hi: 8 },
  { label: "Year 9–10", lo: 9, hi: 10 },
  { label: "Year 11–12", lo: 11, hi: 12 },
];

export interface ProgressStudent {
  dob: Date | null;
  /** R2-4: the recorded school year (User.foundationYear) wins over date of birth. */
  foundationYear?: number | null;
  /** Current level of each placement. */
  levels: { ageYear: number; ageMonth: number }[];
}

export interface ProgressRow {
  label: string;
  values: Record<GapBucket, number>;
  n: number;
}

/**
 * Student progress vs level by year group: each placed student with a date of birth counts once,
 * in the bucket of their average gap across subjects. Empty year groups are left out.
 */
export function progressByYear(students: ProgressStudent[], now: Date, tz: string): { rows: ProgressRow[]; counted: number } {
  const calendarYear = zonedParts(now, tz).year;
  const rows: ProgressRow[] = YEAR_GROUPS.map((g) => ({ label: g.label, values: { behind2: 0, behind1: 0, within: 0, ahead: 0 }, n: 0 }));
  let counted = 0;
  for (const s of students) {
    if (!s.dob || s.levels.length === 0) continue;
    const age = chronoAge(s.dob, now);
    if (age < 0) continue;
    const gap = s.levels.reduce((a, l) => a + levelGap(age, l.ageYear, l.ageMonth), 0) / s.levels.length;
    const year = expectedSchoolYear(s.dob, s.foundationYear, calendarYear);
    if (year === null) continue; // not yet at school: in no year group
    const gi = YEAR_GROUPS.findIndex((g) => year >= g.lo && year <= g.hi);
    if (gi === -1) continue;
    rows[gi].values[gapBucket(gap)] += 1;
    rows[gi].n += 1;
    counted += 1;
  }
  return { rows: rows.filter((r) => r.n > 0), counted };
}

export interface BacklogItem {
  submittedAt: Date;
  tutorId: string | null;
}

export const SLA_HOURS = 48;

export const BACKLOG_BUCKETS: { label: string; maxHours: number; color: string }[] = [
  { label: "< 24 h", maxHours: 24, color: "#8CC3A2" },
  { label: "24–48 h", maxHours: 48, color: "#E3C46B" },
  { label: "2–5 days", maxHours: 120, color: "#E3A26B" },
  { label: "> 5 days", maxHours: Infinity, color: "#C2362B" },
];

/** Marking backlog by age, the count past the 48 h SLA, and the most of those waiting on one tutor. */
export function markingBacklog(items: BacklogItem[], now: Date): {
  buckets: { label: string; count: number; color: string }[];
  total: number;
  pastSla: number;
  pastSlaOneTutor: number;
} {
  const counts = BACKLOG_BUCKETS.map(() => 0);
  const late = new Map<string, number>();
  let pastSla = 0;
  for (const it of items) {
    // A hand-in stamped slightly in the future (clock skew) counts as just handed in, so buckets always add up.
    const hours = Math.max(0, (now.getTime() - it.submittedAt.getTime()) / 3_600_000);
    counts[BACKLOG_BUCKETS.findIndex((b) => hours < b.maxHours)] += 1;
    if (hours >= SLA_HOURS) {
      pastSla += 1;
      if (it.tutorId) late.set(it.tutorId, (late.get(it.tutorId) ?? 0) + 1);
    }
  }
  return {
    buckets: BACKLOG_BUCKETS.map((b, i) => ({ label: b.label, count: counts[i], color: b.color })),
    total: items.length,
    pastSla,
    pastSlaOneTutor: Math.max(0, ...late.values()),
  };
}

export interface TutorInput {
  id: string;
  name: string;
  /** One entry per session in the period. */
  sessions: { students: number; minutes: number }[];
  toMark: number;
}

export interface TutorRow {
  id: string;
  name: string;
  /** Average students per session, null with no sessions. */
  avg: number | null;
  sessions: number;
  hours: number;
  toMark: number;
}

/** Tutor utilisation rows: busiest first, then by name. */
export function tutorUtilisation(tutors: TutorInput[]): TutorRow[] {
  return tutors
    .map((t) => {
      const seats = t.sessions.reduce((a, s) => a + s.students, 0);
      const minutes = t.sessions.reduce((a, s) => a + s.minutes, 0);
      return {
        id: t.id,
        name: t.name,
        avg: t.sessions.length ? Math.round((seats / t.sessions.length) * 10) / 10 : null,
        sessions: t.sessions.length,
        hours: Math.round((minutes / 60) * 10) / 10,
        toMark: t.toMark,
      };
    })
    .sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name));
}

export type DeltaTone = "up" | "warn" | "neutral";
export interface Delta {
  text: string;
  tone: DeltaTone;
}

/** Below this earlier value a percentage misleads (1 → 132 is "+13100%"): say where it came from instead (R2-2). */
export const MIN_PERCENT_BASE = 10;
const MAX_PERCENT = 999;

/** "+14% vs Term 3" (green when up, amber when down); "Up from 1 (vs Term 3)" on a tiny baseline; capped at ±999%. Null without a baseline. */
export function percentDelta(current: number, previous: number, vs: string, higherIsBetter = true): Delta | null {
  if (!(previous > 0)) return null;
  if (current === previous) return { text: `No change ${vs}`, tone: "neutral" };
  const tone: DeltaTone = current > previous === higherIsBetter ? "up" : "warn";
  if (previous < MIN_PERCENT_BASE) return { text: `${current > previous ? "Up" : "Down"} from ${previous} (${vs})`, tone };
  const change = Math.round(((current - previous) / previous) * 100);
  if (change === 0) return { text: `No change ${vs}`, tone: "neutral" };
  const size = Math.abs(change) > MAX_PERCENT ? `${MAX_PERCENT}%+` : `${Math.abs(change)}%`;
  return { text: `${change > 0 ? "+" : "−"}${size} ${vs}`, tone };
}

/** "+9 vs Term 3" for counts (green when up). Null when the earlier period had none: there is nothing to compare with (R2-2). */
export function countDelta(current: number, previous: number, vs: string): Delta | null {
  if (previous === 0) return null;
  const d = current - previous;
  if (d === 0) return { text: `No change ${vs}`, tone: "neutral" };
  return { text: `${d > 0 ? "+" : "−"}${Math.abs(d)} ${vs}`, tone: d > 0 ? "up" : "warn" };
}

/** "−1.5 pts vs Term 3" for rates already in percent. */
export function pointsDelta(current: number | null, previous: number | null, vs: string): Delta | null {
  if (current === null || previous === null) return null;
  const d = Math.round((current - previous) * 10) / 10;
  if (d === 0) return { text: `No change ${vs}`, tone: "neutral" };
  return { text: `${d > 0 ? "+" : "−"}${Math.abs(d)} pts ${vs}`, tone: d > 0 ? "up" : "warn" };
}

const PRESENT = new Set(["PRESENT", "LATE"]);
const MARKED = new Set(["PRESENT", "LATE", "ABSENT", "EXCUSED"]);

/** Share of marked attendance records that were present or late, in percent (one decimal). Null when none are marked. */
export function attendanceRate(statuses: string[]): number | null {
  return attendanceRateFromCounts(statuses.map((status) => ({ status, _count: 1 })));
}

/** attendanceRate from `groupBy({ by: ["status"], _count: true })` rows (AUD-performance-5): same rule, no rows pulled. */
export function attendanceRateFromCounts(counts: { status: string; _count: number }[]): number | null {
  let marked = 0;
  let present = 0;
  for (const c of counts) {
    if (MARKED.has(c.status)) marked += c._count;
    if (PRESENT.has(c.status)) present += c._count;
  }
  if (marked === 0) return null;
  return Math.round((present / marked) * 1000) / 10;
}

/** One week of the attendance strip: attended, missed, or a school-holiday week the student wasn't there (R2-4). */
export type AttendanceWeek = boolean | "holiday";

/**
 * Attendance over the last `weeks` weeks, oldest first: attended when the student was present in any
 * session that week, missed when they were only marked absent/excused. Weeks with nothing marked are left out.
 * R2-4: with `isHoliday`, a week wholly in the school holidays without attendance is "holiday", not missed.
 */
export function attendanceWeeks(
  records: { at: Date; status: string }[],
  now: Date,
  weeks = 8,
  isHoliday?: (start: Date, end: Date) => boolean,
): AttendanceWeek[] {
  const slots: (boolean | null)[] = Array.from({ length: weeks }, () => null);
  for (const r of records) {
    if (!MARKED.has(r.status)) continue;
    const ago = Math.floor((now.getTime() - r.at.getTime()) / (7 * DAY));
    if (ago < 0 || ago >= weeks) continue;
    const i = weeks - 1 - ago;
    slots[i] = slots[i] === true || PRESENT.has(r.status);
  }
  const out: AttendanceWeek[] = [];
  slots.forEach((s, i) => {
    if (s === null) return;
    const ago = weeks - 1 - i;
    const end = new Date(now.getTime() - ago * 7 * DAY);
    out.push(s === false && isHoliday?.(new Date(end.getTime() - 7 * DAY), end) ? "holiday" : s);
  });
  return out;
}

export interface RiskSignal {
  studentId: string;
  name: string;
  reason: string;
  tutor: string | null;
}

export interface RiskRow {
  studentId: string;
  name: string;
  reasons: string[];
  tutor: string | null;
  severity: "high" | "medium";
}

/** One row per student, reasons de-duplicated; two or more reasons is high risk. Highest risk first. */
export function mergeRisk(signals: RiskSignal[]): RiskRow[] {
  const byStudent = new Map<string, RiskRow>();
  for (const s of signals) {
    const row = byStudent.get(s.studentId) ?? { studentId: s.studentId, name: s.name, reasons: [], tutor: null, severity: "medium" as const };
    if (!row.reasons.includes(s.reason)) row.reasons.push(s.reason);
    row.tutor = row.tutor ?? s.tutor;
    byStudent.set(s.studentId, row);
  }
  return [...byStudent.values()]
    .map((r) => ({ ...r, severity: r.reasons.length >= 2 ? ("high" as const) : ("medium" as const) }))
    .sort((a, b) => b.reasons.length - a.reasons.length || a.name.localeCompare(b.name));
}

const SUBJECT_WORDS: Record<string, string> = {
  MATHEMATICS: "maths",
  ENGLISH: "English",
  SCIENCE: "science",
  STEM: "STEM",
  READING: "reading",
  WRITING: "writing",
};

/** TuitionSubject → the word used in sentences ("MATHEMATICS" → "numeracy", "ENGLISH" → "English"). */
export function subjectWord(subject: string): string {
  return SUBJECT_WORDS[subject.toUpperCase()] ?? subject.toLowerCase();
}

/** "$68.4k", "$950", "$1.2m": compact AUD for chart labels and KPI values. */
export function compactAud(v: number): string {
  const a = Math.abs(v);
  const sign = v < 0 ? "−" : "";
  if (a >= 1_000_000) return `${sign}$${(a / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  if (a >= 1000) return `${sign}$${(a / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `${sign}$${Math.round(a)}`;
}

/**
 * R2-14: what each supervisor figure counts, for its tile's hint (docs/metrics.md is the glossary).
 * One name per figure: "Lessons marked" (any score, in the period) is not "Lessons mastered" (at the pass mark, current level).
 */
export const METRIC_HINT = {
  activeStudents: (period: string) => `Students booked into at least one session ${period}`,
  lessonsMarked: (period: string) => `Level lessons marked ${period}, at any score`,
  lessonsMastered: "Lessons mastered at each student's current level, at their pass mark",
} as const;
