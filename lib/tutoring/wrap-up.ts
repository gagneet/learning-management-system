// @featuretrace:session-wrap-up — WF-3b rules: which students need a wrap-up, until when, and the outcome suggested per lesson.
// Layer: domain
// Data flow: plan items + graded attempts + register → lessonGroups / suggestOutcome → wrap-up page and POST wrap-up (centre-scoped)
// Related: lib/tutoring/wrap-up-load.ts
//          app/api/academic/sessions/[sessionId]/wrap-up/route.ts
//          app/dashboard/tutor/attendance/[sessionId]/page.tsx
//          docs/research/session-close-and-resume.md (§3)
// Tests: tests/api/session-wrap-up.test.ts
import type { AttemptStatus, PlanItemKind, PlanItemStatus, SessionOutcomeKind, SessionStatus } from "@prisma/client";
import { sessionEnd } from "@/lib/tutoring/my-day";
import { DEFAULT_RULES, type MasteryRules } from "@/lib/tutoring/mastery-rules";

export const OUTCOMES: readonly SessionOutcomeKind[] = ["ADVANCE", "REPEAT", "CONTINUE", "NOT_ASSESSED"];
export const OUTCOME_LABEL: Record<SessionOutcomeKind, string> = {
  ADVANCE: "Advance",
  REPEAT: "Repeat",
  CONTINUE: "Continue next time",
  NOT_ASSESSED: "Not assessed",
};
const DAY = 24 * 60 * 60_000;
export const FAMILY_NOTE_MAX = 2000;
const GRADED: AttemptStatus[] = ["AUTO_GRADED", "GRADED"];
const WAITING: AttemptStatus[] = ["SUBMITTED", "UNDER_REVIEW"];

export interface WrapUpItem {
  id: string;
  kind: PlanItemKind;
  status: PlanItemStatus;
  title: string;
  plannedMinutes: number;
  startedAt: Date | null;
  completedAt: Date | null;
  exerciseId: string | null;
  ageLessonId: string | null;
  ageLesson: { title: string; lessonNumber: number } | null;
  /** Paper pieces for this item not marked yet. */
  unmarkedPaper: number;
}
export interface WrapUpAttempt {
  exerciseId: string;
  score: number | null;
  maxScore: number;
  status: AttemptStatus;
  submittedAt: Date | null;
  /** Final answers, [{questionIndex, isCorrect?}] (ExerciseAttempt.answers). */
  answers?: unknown;
  /** First Check verdicts, [{questionIndex, correct}] (ExerciseAttempt.firstTry). */
  firstTry?: unknown;
  /** R2-8: wrong tries and "answer shown" per question (ExerciseAttempt.itemSupport). */
  itemSupport?: unknown;
}
export interface LessonGroup {
  ageLessonId: string | null;
  title: string;
  items: WrapUpItem[];
}

export const isAttended = (status: string | null | undefined): boolean => status === "PRESENT" || status === "LATE";

/** Plan items (skipped left out by the caller) per level lesson, in plan order. A student with no plan gets one empty group. */
export function lessonGroups(items: WrapUpItem[]): LessonGroup[] {
  const groups = new Map<string | null, LessonGroup>();
  for (const i of items) {
    const g = groups.get(i.ageLessonId);
    if (g) g.items.push(i);
    else {
      const title = i.ageLesson ? `Lesson ${i.ageLesson.lessonNumber}: ${i.ageLesson.title}` : "Other work";
      groups.set(i.ageLessonId, { ageLessonId: i.ageLessonId, title, items: [i] });
    }
  }
  return groups.size ? [...groups.values()] : [{ ageLessonId: null, title: "This session", items: [] }];
}

/** The latest attempt per exercise of these items. */
function latestAttempts(items: WrapUpItem[], attempts: WrapUpAttempt[]): WrapUpAttempt[] {
  const ids = new Set(items.map((i) => i.exerciseId).filter((id): id is string => id !== null));
  const latest = new Map<string, WrapUpAttempt>();
  for (const a of attempts) {
    if (!ids.has(a.exerciseId) || !(GRADED.includes(a.status) || WAITING.includes(a.status))) continue;
    const prev = latest.get(a.exerciseId);
    if (!prev || (a.submittedAt?.getTime() ?? 0) >= (prev.submittedAt?.getTime() ?? 0)) latest.set(a.exerciseId, a);
  }
  return [...latest.values()];
}

/** Score over the items' exercises from each one's latest graded attempt, as a whole percentage; null with none graded. */
export function scorePercent(items: WrapUpItem[], attempts: WrapUpAttempt[]): number | null {
  const graded = latestAttempts(items, attempts).filter((a) => GRADED.includes(a.status) && a.score !== null);
  const max = graded.reduce((n, a) => n + a.maxScore, 0);
  return max > 0 ? Math.round((graded.reduce((n, a) => n + (a.score ?? 0), 0) / max) * 100) : null;
}

type Verdict = { questionIndex: number; ok: boolean };
function verdicts(value: unknown, key: "isCorrect" | "correct"): Verdict[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v: unknown) => {
    const r = v as Record<string, unknown> | null;
    return r && typeof r.questionIndex === "number" && typeof r[key] === "boolean" ? [{ questionIndex: r.questionIndex, ok: r[key] as boolean }] : [];
  });
}

/**
 * WF-3e (WF-7): share of questions right the first time, over the same latest graded attempts as `scorePercent`. A question
 * the student checked counts by its first Check; one never checked counts by its final answer. Null with no marked answers.
 */
export function firstTryPercent(items: WrapUpItem[], attempts: WrapUpAttempt[]): number | null {
  let right = 0;
  let total = 0;
  for (const a of latestAttempts(items, attempts).filter((x) => GRADED.includes(x.status))) {
    const first = new Map(verdicts(a.firstTry, "correct").map((v) => [v.questionIndex, v.ok]));
    for (const f of verdicts(a.answers, "isCorrect")) {
      total += 1;
      if (first.get(f.questionIndex) ?? f.ok) right += 1;
    }
  }
  return total > 0 ? Math.round((right / total) * 100) : null;
}

/** R2-8: questions whose answer had to be shown, over the same latest attempts as `scorePercent`. */
export function answersShown(items: WrapUpItem[], attempts: WrapUpAttempt[]): number {
  let shown = 0;
  for (const a of latestAttempts(items, attempts)) {
    if (Array.isArray(a.itemSupport)) shown += (a.itemSupport as { shown?: unknown }[]).filter((r) => r?.shown === true).length;
  }
  return shown;
}

/**
 * The suggestion for one lesson (research §3, Kumon pattern). Null = nothing to go on yet (work waiting for marking);
 * the tutor decides either way.
 */
export function suggestOutcome(w: {
  attended: boolean;
  items: WrapUpItem[];
  attempts: WrapUpAttempt[];
  /** WF-3g: the student's pass mark and time factor (organisation → centre → student). */
  rules?: MasteryRules;
}): SessionOutcomeKind | null {
  const rules = w.rules ?? DEFAULT_RULES;
  if (!w.attended) return "NOT_ASSESSED";
  if (w.items.some((i) => i.status === "TODO" || i.status === "IN_PROGRESS")) return "CONTINUE";
  const latest = latestAttempts(w.items, w.attempts);
  if (w.items.some((i) => i.unmarkedPaper > 0) || latest.some((a) => WAITING.includes(a.status) || a.score === null)) return null;
  const score = scorePercent(w.items, w.attempts);
  if (score === null) return "NOT_ASSESSED";
  // Time gates computer work only: it is the only kind with reliable start/finish times (written work is done on paper,
  // tutor-led time is the tutor's). With no computer items the suggestion rests on the score alone (research §3).
  const timed = w.items.filter((i) => i.kind === "COMPUTER" && i.status === "DONE" && i.startedAt && i.completedAt);
  const spent = timed.reduce((n, i) => n + (i.completedAt!.getTime() - i.startedAt!.getTime()), 0);
  const allowed = timed.reduce((n, i) => n + i.plannedMinutes * 60_000 * rules.timeFactor, 0);
  return score >= rules.passMark && spent <= allowed ? "ADVANCE" : "REPEAT";
}

/** After this, only a centre leader can save the wrap-up, and it no longer shows as outstanding. */
export function wrapUpDeadline(s: { startTime: Date; endTime: Date | null; duration: number | null }, wrapUpDays: number): Date {
  return new Date(sessionEnd(s).getTime() + wrapUpDays * DAY);
}

/** A wrap-up is due once the session is completed or the student's own part has ended, until it is saved. */
export function needsWrapUp(status: SessionStatus, endedAt: Date | null, wrapUpAt: Date | null): boolean {
  if (wrapUpAt || status === "CANCELLED") return false;
  return status === "COMPLETED" || endedAt !== null;
}
