// @featuretrace:student-home — Pure shaping for the student home (all three age tiers): plan steps, homework, levels, weekly run.
// Layer: domain
// Data flow: lib/student-home-data.ts (Prisma rows) → these functions → StudentHomeView → components/student-home/*
// Related: lib/student-home-data.ts
//          app/dashboard/student/page.tsx
//          lib/tutoring/plan-item.ts (currentPlanItem)
//          lib/tutoring/levels.ts (students see Year levels only)
// Tests: tests/api/student-home.test.ts
import { formatInZone } from "@/lib/academic/timezone";
import { SUBJECT_LABEL } from "@/lib/subjects";
import type { AttendanceStatus, CatchUpStatus, HomeworkStatus, PlanItemKind, PlanItemStatus, SessionStatus, TuitionSubject } from "@prisma/client";
import { currentPlanItem } from "@/lib/tutoring/plan-item";
import { YEAR_LEVEL_PENDING } from "@/lib/tutoring/levels";
import { levelProgress } from "@/lib/academic/promotion-readiness";
import { TERMS } from "@/lib/curriculum/terms";

const DAY = 86_400_000;

/** Every assessment level has 25 progressive lessons, then a promotion test. */

export const SUBJECT_NAME: Record<TuitionSubject, string> = SUBJECT_LABEL;

// ── Dates in the centre's zone ────────────────────────────────────────────────

/** "2026-12-02" for an instant as seen in `tz`. */
export function dayKey(d: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Whole calendar days from `now` to `d` in `tz` (0 = same day, 1 = tomorrow, -1 = yesterday). */
export function dayDiff(d: Date, now: Date, tz: string): number {
  return Math.round((Date.parse(dayKey(d, tz)) - Date.parse(dayKey(now, tz))) / DAY);
}

const weekday = (d: Date, tz: string) => new Intl.DateTimeFormat("en-AU", { timeZone: tz, weekday: "long" }).format(d);
const shortDate = (d: Date, tz: string) => new Intl.DateTimeFormat("en-AU", { timeZone: tz, day: "numeric", month: "short" }).format(d);

/** "today", "yesterday", "tomorrow", a weekday within the last week, else "1 Nov". */
export function relativeDay(d: Date, now: Date, tz: string): string {
  const diff = dayDiff(d, now, tz);
  if (diff === 0) return "today";
  if (diff === -1) return "yesterday";
  if (diff === 1) return "tomorrow";
  if (diff < 0 && diff > -7) return weekday(d, tz);
  return shortDate(d, tz);
}

export function timeText(d: Date, tz: string): string {
  return formatInZone(d, tz, "time");
}

export function longDate(d: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-AU", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(d);
}

// ── Today's session and plan ──────────────────────────────────────────────────

interface SessionTiming {
  status: SessionStatus;
  startTime: Date;
  endTime: Date | null;
  duration: number | null;
}

const sessionEnd = (s: SessionTiming) => s.endTime ?? new Date(s.startTime.getTime() + (s.duration ?? 60) * 60_000);

/** The session the home is about: a LIVE one, else the next not yet over, else the day's last (its plan shows what was done). */
export function focusSession<T extends SessionTiming>(sessions: T[], now: Date): T | null {
  if (sessions.length === 0) return null;
  const sorted = [...sessions].sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  return sorted.find((s) => s.status === "LIVE") ?? sorted.find((s) => sessionEnd(s) > now) ?? sorted[sorted.length - 1];
}

export interface PlanItemRow {
  id: string;
  order: number;
  kind: PlanItemKind;
  title: string;
  plannedMinutes: number;
  status: PlanItemStatus;
  exerciseId: string | null;
}

export type StepState = "done" | "now" | "todo";

export interface PlanStep {
  id: string;
  title: string;
  kind: PlanItemKind;
  minutes: number;
  state: StepState;
}

export interface PlanView {
  steps: PlanStep[];
  doneCount: number;
  continueHref: string | null;
  continueTitle: string | null;
}

/** Steps in order; the current one (in progress, else first to do) is "now". Continue opens it. */
export function planSteps(items: PlanItemRow[], ids: { sessionId: string; enrollmentId: string }): PlanView {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const current = currentPlanItem(sorted);
  const steps: PlanStep[] = sorted.map((i) => ({
    id: i.id,
    title: i.title,
    kind: i.kind,
    minutes: i.plannedMinutes,
    state: i.status === "DONE" || i.status === "SKIPPED" ? "done" : i.id === current?.id ? "now" : "todo",
  }));
  const continueHref = !current
    ? null
    : current.kind === "COMPUTER" && current.exerciseId
      ? `/dashboard/student/exercises/${current.exerciseId}?enrollment=${ids.enrollmentId}`
      : `/dashboard/student/session/${ids.sessionId}`;
  return { steps, doneCount: steps.filter((s) => s.state === "done").length, continueHref, continueTitle: current?.title ?? null };
}

export type YoungLook = "done" | "now" | "paper" | "tutor" | "later";

/**
 * Ages 5–8: three big cards around the current step (the last done one, now, the next).
 * A tutor-led step is always "With your tutor", even when it is the current one: there is nothing to Start (R2-9).
 */
export function youngSteps(steps: PlanStep[]): (PlanStep & { look: YoungLook })[] {
  const at = steps.findIndex((s) => s.state === "now");
  const centre = at === -1 ? steps.length - 1 : at;
  const start = Math.max(0, Math.min(centre - 1, steps.length - 3));
  return steps.slice(start, start + 3).map((s) => ({
    ...s,
    look: s.state === "done" ? "done" : s.kind === "TUTOR_LED" ? "tutor" : s.state === "now" ? "now" : s.kind === "WRITTEN" ? "paper" : "later",
  }));
}

// ── Homework ──────────────────────────────────────────────────────────────────

export interface HomeworkInput {
  id: string;
  status: HomeworkStatus;
  dueDate: Date;
  totalScore: number | null;
  totalMaxScore: number;
  exercise: { id: string; title: string };
  course: { title: string } | null;
  assignedBy: { name: string | null } | null;
  exercises: { isCompleted: boolean }[];
}

export type HomeworkTone = "soon" | "normal" | "done";

export interface HomeworkRow {
  id: string;
  title: string;
  subtitle: string;
  open: boolean;
  pct: number;
  progressText: string;
  dueText: string;
  tone: HomeworkTone;
  href: string;
}

export const HANDED_IN: HomeworkStatus[] = ["SUBMITTED", "GRADED", "RETURNED"];

export function dueWords(due: Date, now: Date, tz: string): { text: string; soon: boolean } {
  const diff = dayDiff(due, now, tz);
  if (diff < 0) return { text: "Overdue", soon: true };
  if (diff === 0) return { text: "Due today", soon: true };
  if (diff === 1) return { text: "Due tomorrow", soon: true };
  if (diff < 7) return { text: `Due ${weekday(due, tz)}`, soon: false };
  return { text: `Due ${shortDate(due, tz)}`, soon: false };
}

/** Open work first (soonest due), then handed-in or marked work. */
export function homeworkRows(list: HomeworkInput[], now: Date, tz: string): HomeworkRow[] {
  const rows = list.map((h): HomeworkRow => {
    const open = !HANDED_IN.includes(h.status);
    const total = Math.max(1, h.exercises.length);
    const done = open ? h.exercises.filter((e) => e.isCompleted).length : total;
    const marked = h.status === "GRADED" || h.status === "RETURNED";
    const scored = marked && h.totalScore !== null && h.totalMaxScore > 0;
    const due = dueWords(h.dueDate, now, tz);
    const n = h.exercises.length || 1;
    return {
      id: h.id,
      title: h.exercise.title,
      subtitle: `${h.course?.title ?? (h.assignedBy?.name ? `From ${h.assignedBy.name}` : "Homework")} · ${n} exercise${n === 1 ? "" : "s"}`,
      open,
      pct: Math.round((done / total) * 100),
      progressText: scored ? `${h.totalScore} / ${h.totalMaxScore}` : !open ? "Handed in" : done === 0 ? "Not started" : `${done} of ${total} done`,
      dueText: marked ? "Feedback ready" : !open ? "Handed in" : due.text,
      tone: !open ? "done" : due.soon ? "soon" : "normal",
      href: `/dashboard/student/exercises/${h.exercise.id}?homework=${h.id}`,
    };
  });
  const dueAt = new Map(list.map((h) => [h.id, h.dueDate.getTime()]));
  return rows.sort((a, b) => Number(b.open) - Number(a.open) || (dueAt.get(a.id) ?? 0) - (dueAt.get(b.id) ?? 0));
}

/** Open homework due in the next 7 days, with the soonest named ("Due tomorrow: Essay plan"). */
export function dueThisWeek(list: HomeworkInput[], now: Date, tz: string): { count: number; soonest: string | null } {
  const open = list
    .filter((h) => !HANDED_IN.includes(h.status) && dayDiff(h.dueDate, now, tz) < 7)
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  const first = open[0];
  return { count: open.length, soonest: first ? `${dueWords(first.dueDate, now, tz).text}: ${first.exercise.title}` : null };
}

// ── Levels ────────────────────────────────────────────────────────────────────

interface AgeLevel {
  ageYear: number;
  ageMonth: number;
}

/** An assessment age as a Year-level number (age 10.01 = Year 5.0). Never shown as an assessment age. */
export const yearUnits = (a: AgeLevel) => Math.round((a.ageYear - 5 + (a.ageMonth - 1) / 12) * 100) / 100;

function ageInYears(dob: Date, at: Date): number {
  return (at.getTime() - dob.getTime()) / (365.25 * DAY);
}

export type VsTone = "ahead" | "at" | "behind";

/** Assessed level against the student's age: within 3 months is "at level", else ±years to one decimal. */
export function vsYear(level: AgeLevel, dob: Date | null, now: Date): { text: string; tone: VsTone } | null {
  if (!dob) return null;
  const delta = level.ageYear + (level.ageMonth - 1) / 12 - ageInYears(dob, now);
  if (Math.abs(delta) < 0.25) return { text: "at level", tone: "at" };
  const v = Math.abs(delta).toFixed(1);
  return delta > 0 ? { text: `+${v} yrs`, tone: "ahead" } : { text: `−${v} yrs`, tone: "behind" };
}

export interface PlacementInput {
  id: string;
  subject: TuitionSubject;
  lessonsCompleted: number;
  /** R2-1: lessons the current level has for this centre (withLessonsRequired). */
  lessonsRequired: number;
  status: string;
  readyForPromotion: boolean;
  currentAge: AgeLevel & { australianYear: string | null };
}

export interface SubjectLevel {
  placementId: string;
  subject: TuitionSubject;
  subjectName: string;
  yearLabel: string;
  done: number;
  total: number;
  promotionNext: boolean;
  nextText: string;
  vs: { text: string; tone: VsTone } | null;
}

export function subjectLevels(placements: PlacementInput[], dob: Date | null, now: Date): SubjectLevel[] {
  return placements.map((p) => {
    const lp = levelProgress(p.lessonsCompleted, p.lessonsRequired, p.readyForPromotion || p.status === "PROMOTION_PENDING");
    return {
      placementId: p.id,
      subject: p.subject,
      subjectName: SUBJECT_NAME[p.subject],
      yearLabel: p.currentAge.australianYear ?? YEAR_LEVEL_PENDING,
      done: lp.mastered,
      total: lp.required,
      promotionNext: lp.ready,
      nextText: lp.ready
        ? `${TERMS.levelTest} next`
        : lp.required === 0
          ? "No lessons at this level yet"
          : `${lp.left} lesson${lp.left === 1 ? "" : "s"}, then the ${TERMS.levelTest}`,
      vs: vsYear(p.currentAge, dob, now),
    };
  });
}

/** Ages 5–8 see 8 stepping stones at a time: the stretch of the level they are on. */
export function pathWindow(done: number, total: number, size = 8): { done: number; total: number } {
  const d = Math.max(0, Math.min(total, done));
  const start = Math.min(Math.floor(d / size) * size, Math.max(0, total - size));
  return { done: d - start, total: Math.min(size, total - start) };
}

/** Reading first for the young path (then English, then whatever the child has). */
export function readingFirst<T extends { subject: TuitionSubject }>(levels: T[]): T | null {
  const order: TuitionSubject[] = ["READING", "ENGLISH", "WRITING", "MATHEMATICS", "SCIENCE", "STEM"];
  return [...levels].sort((a, b) => order.indexOf(a.subject) - order.indexOf(b.subject))[0] ?? null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export interface LevelChartData {
  xLabels: string[];
  level: (number | null)[];
  expected: (number | null)[];
}

/**
 * The last `months` months: the assessed level at each month's end (latest change before it, in Year units)
 * and, with a date of birth, the level expected for the student's age (dashed). No history → null.
 */
export function levelChart(history: { createdAt: Date; toAge: AgeLevel }[], dob: Date | null, now: Date, tz: string, months = 6): LevelChartData | null {
  if (history.length === 0) return null;
  const sorted = [...history].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const [y, m] = dayKey(now, tz).split("-").map(Number);
  const xLabels: string[] = [];
  const level: (number | null)[] = [];
  const expected: (number | null)[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const monthStart = new Date(Date.UTC(y, m - 1 - i, 1));
    const monthEnd = new Date(Date.UTC(y, m - i, 1) - 1);
    const at = monthEnd > now ? now : monthEnd;
    xLabels.push(MONTHS[monthStart.getUTCMonth()]);
    const last = sorted.filter((h) => h.createdAt <= at).pop();
    level.push(last ? yearUnits(last.toAge) : null);
    expected.push(dob ? Math.round((ageInYears(dob, at) - 5) * 100) / 100 : null);
  }
  return level.some((v) => v !== null) ? { xLabels, level, expected } : null;
}

// ── Weekly run (9–13) ─────────────────────────────────────────────────────────

export interface AttendanceInput {
  status: AttendanceStatus;
  sessionStart: Date;
  catchUpStatus: CatchUpStatus | null;
}

export type RunState = "on" | "fixed" | "off";

export interface RunWeek {
  label: string;
  state: RunState;
}

/**
 * The last `weeks` weeks (oldest first): attended → on; an absence repaired by a finished catch-up → "Fixed";
 * anything else is neutral (paused, never "lost"). No attendance in the window → null (nothing honest to show).
 */
export function weeklyRun(records: AttendanceInput[], now: Date, weeks = 6): { weeks: RunWeek[]; count: number } | null {
  const from = now.getTime() - weeks * 7 * DAY;
  const inWindow = records.filter((r) => r.sessionStart.getTime() >= from && r.sessionStart <= now);
  if (inWindow.length === 0) return null;
  const out: RunWeek[] = Array.from({ length: weeks }, (_, i) => {
    const lo = from + i * 7 * DAY;
    const hi = lo + 7 * DAY;
    const wk = inWindow.filter((r) => r.sessionStart.getTime() >= lo && r.sessionStart.getTime() < hi);
    const state: RunState = wk.some((r) => r.status === "PRESENT" || r.status === "LATE")
      ? "on"
      : wk.some((r) => r.status === "ABSENT" && r.catchUpStatus === "COMPLETED")
        ? "fixed"
        : "off";
    return { label: state === "fixed" ? "Fixed" : `W${i + 1}`, state };
  });
  return { weeks: out, count: out.filter((w) => w.state !== "off").length };
}
