// @featuretrace:tutor-session-views — Pure shaping for the tutor planner, sessions calendar and session page.
// Layer: domain
// Data flow: planner / sessions / session pages → these helpers → presentation (global)
// Related: lib/tutoring/plan.ts (buildStudentPlan — the same rules the server uses to create plans)
//          lib/tutoring/console.ts (studentLocation, groupByLocation)
//          app/dashboard/tutor/planner/SessionPlannerClient.tsx
//          app/dashboard/tutor/sessions/page.tsx
//          app/dashboard/tutor/sessions/[id]/page.tsx
// Tests: tests/api/tutor-session-views.test.ts
import { formatInZone } from "@/lib/academic/timezone";
import type { AttendanceLocation, PlanItemKind, SessionMode } from "@prisma/client";
import { buildStudentPlan, type PlanItemDraft } from "@/lib/tutoring/plan";
import { groupByLocation, studentLocation, type ConsoleLocation } from "@/lib/tutoring/console";

// ── Planner preview ─────────────────────────────────────────────────────────────────────────

export interface PreviewStudent {
  id: string;
  name: string;
  /** The level lesson the plan will be built from (the student's current lesson), if any. */
  lesson: { id: string; title: string } | null;
}

export interface StudentPreview {
  studentId: string;
  studentName: string;
  items: PlanItemDraft[];
}

/** Each picked student's plan, in pick order, built exactly as POST sessions/manage will build it. */
export function previewPlans(students: PreviewStudent[], lessonMinutes: number): StudentPreview[] {
  return students.map((s, index) => ({
    studentId: s.id,
    studentName: s.name,
    items: buildStudentPlan({
      index,
      groupSize: students.length,
      lessonMinutes,
      lesson: s.lesson && { id: s.lesson.id, title: s.lesson.title, exerciseIds: [] },
    }),
  }));
}

export interface PlanLane {
  kind: PlanItemKind;
  label: string;
  totalMinutes: number;
  items: { studentId: string; studentName: string; title: string; startMinute: number; plannedMinutes: number }[];
}

const LANES: { kind: PlanItemKind; label: string }[] = [
  { kind: "COMPUTER", label: "Computer" },
  { kind: "TUTOR_LED", label: "With tutor" },
  { kind: "WRITTEN", label: "Written" },
];

/** The preview regrouped by kind of work: computer, with tutor, written; each lane in start order. */
export function planLanes(plans: StudentPreview[]): PlanLane[] {
  return LANES.map(({ kind, label }) => {
    const items = plans
      .flatMap((p) =>
        p.items
          .filter((i) => i.kind === kind)
          .map((i) => ({ studentId: p.studentId, studentName: p.studentName, title: i.title, startMinute: i.startMinute, plannedMinutes: i.plannedMinutes })),
      )
      .sort((a, b) => a.startMinute - b.startMinute);
    return { kind, label, items, totalMinutes: items.reduce((n, i) => n + i.plannedMinutes, 0) };
  });
}

// ── Sessions calendar ───────────────────────────────────────────────────────────────────────

export interface CalendarDay<S> {
  key: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  sessions: S[];
}

const ymd = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** "YYYY-MM-DD" of an instant in a zone (kept free of server imports so the planner can use this module). */
const localDay = (instant: Date, timeZone: string): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(instant);

/** "2026-12" for the ?month= param (month is 0-based). */
export const monthParam = (year: number, month: number): string => `${year}-${String(month + 1).padStart(2, "0")}`;

export function shiftMonth(year: number, month: number, by: number): { year: number; month: number } {
  const total = year * 12 + month + by;
  return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
}

/**
 * The month (0-based) as Monday-first weeks. Sessions land on their centre-local day; days outside the month
 * pad the first and last week and carry no sessions.
 */
export function monthGrid<S extends { startTime: Date }>(
  year: number,
  month: number,
  sessions: S[],
  timeZone: string,
  now: Date,
): { label: string; weeks: CalendarDay<S>[][] } {
  const byDay = new Map<string, S[]>();
  for (const s of [...sessions].sort((a, b) => a.startTime.getTime() - b.startTime.getTime())) {
    const k = localDay(s.startTime, timeZone);
    byDay.set(k, [...(byDay.get(k) ?? []), s]);
  }
  const today = localDay(now, timeZone);

  const first = new Date(Date.UTC(year, month, 1));
  const lead = (first.getUTCDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = Math.ceil((lead + daysInMonth) / 7) * 7;

  const days: CalendarDay<S>[] = Array.from({ length: cells }, (_, i) => {
    const d = new Date(Date.UTC(year, month, 1 - lead + i));
    const key = ymd(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const inMonth = d.getUTCMonth() === month;
    return { key, day: d.getUTCDate(), inMonth, isToday: key === today, sessions: inMonth ? byDay.get(key) ?? [] : [] };
  });
  const weeks = Array.from({ length: cells / 7 }, (_, w) => days.slice(w * 7, w * 7 + 7));
  const label = formatInZone(first, "UTC", "monthYear");
  return { label, weeks };
}

// ── Session page ────────────────────────────────────────────────────────────────────────────

/**
 * In the room / Online / Location unknown, by the same rule as the live console (no guessing "in room"): the register's
 * place (`marked`: the tutor's mark, or a parent's "joining online", WF-14b/c) wins over an open video join.
 */
export function rosterGroups<T extends { id: string; marked?: AttendanceLocation | null }>(
  mode: SessionMode,
  students: T[],
  inVideoCall: ReadonlySet<string>,
): { location: ConsoleLocation; title: string; tiles: (T & { location: ConsoleLocation })[] }[] {
  return groupByLocation(students.map((s) => ({ ...s, location: studentLocation(mode, inVideoCall.has(s.id), s.marked) })));
}

export function seatsLabel(count: number, maxStudents: number | null): string {
  if (maxStudents) return `${count} of ${maxStudents} seats`;
  if (count === 0) return "No students yet";
  return `${count} student${count === 1 ? "" : "s"}`;
}
