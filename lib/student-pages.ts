// @featuretrace:student-pages — Pure shaping for the student list/detail pages (sessions, homework, help, goals, catch-ups, levels).
// Layer: domain
// Data flow: app/dashboard/student/*/page.tsx (own rows, centre zone) → these functions → the page's view
// Related: lib/student-home.ts (dates in the centre's zone, homework rows, subject levels)
//          lib/student-band.ts (age tier)
// Tests: tests/api/student-pages.test.ts
import { lessonVerdict, type CompletionForMastery } from "@/lib/academic/promotion-readiness";
import type { CatchUpStatus, HomeworkStatus, PromotionOutcome, SessionMode, SessionStatus } from "@prisma/client";
import type { StudentTier } from "@/lib/student-band";
import { dayDiff, dayKey, dueWords, longDate } from "@/lib/student-home";
import { TERMS } from "@/lib/curriculum/terms";

const MIN = 60_000;
const shortDay = (d: Date, tz: string) => new Intl.DateTimeFormat("en-AU", { timeZone: tz, day: "numeric", month: "short" }).format(d);
const weekdayDate = (d: Date, tz: string) =>
  new Intl.DateTimeFormat("en-AU", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(d).replace(",", "");

// ── Sessions ──────────────────────────────────────────────────────────────────

export type PastAttendance = "Present" | "Late" | "Absent" | "Excused" | "Not marked" | "Cancelled" | "Waiting for the centre to confirm";
const ATTENDANCE_WORD: Partial<Record<string, PastAttendance>> = { PRESENT: "Present", LATE: "Late", ABSENT: "Absent", EXCUSED: "Excused" };

/**
 * A past session's attendance in words. Still SCHEDULED after its start = nobody started it (WF-5): until its tutor or the
 * centre says whether it ran, "Waiting for the centre to confirm" rather than "Not marked".
 */
export function pastAttendance(sessionStatus: SessionStatus, attendance: string | undefined): PastAttendance {
  if (sessionStatus === "CANCELLED") return "Cancelled";
  return ATTENDANCE_WORD[attendance ?? ""] ?? (sessionStatus === "SCHEDULED" ? "Waiting for the centre to confirm" : "Not marked");
}

/** The Join button appears this many minutes before the start. */
export const JOIN_LEAD_MINUTES = 5;

/** Live, or scheduled and between 5 minutes before the start and the end. */
export function joinOpen(
  s: { status: SessionStatus; startTime: Date; endTime: Date | null; duration: number | null },
  now: Date,
): boolean {
  if (s.status === "LIVE") return true;
  if (s.status !== "SCHEDULED") return false;
  const end = s.endTime ?? new Date(s.startTime.getTime() + (s.duration ?? 60) * MIN);
  return now.getTime() >= s.startTime.getTime() - JOIN_LEAD_MINUTES * MIN && now < end;
}

export interface StudentJoin {
  href: string;
  external: boolean;
  label: string;
}

/**
 * Where a student's Join button goes while the join window is open (null when it is closed, or an in-room session has no link).
 * The in-built video room exists only once the tutor has opened it, so until then the student is sent to the centre's
 * meeting link, or to their own session page (plan, help button, and the join link as soon as there is one) — never
 * to a "video session not yet started" dead end.
 */
export function studentJoin(
  s: { id: string; status: SessionStatus; sessionMode: SessionMode; videoRoomUrl: string | null; meetingLink: string | null },
  open: boolean,
): StudentJoin | null {
  if (!open) return null;
  const live = s.status === "LIVE";
  const online = s.sessionMode !== "PHYSICAL";
  if (online && s.videoRoomUrl) return { href: `/dashboard/tutor/sessions/${s.id}/video`, external: false, label: live ? "Join live video" : "Join video" };
  if (s.meetingLink) return { href: s.meetingLink, external: true, label: live ? "Join now" : "Join session" };
  if (online) return { href: `/dashboard/student/session/${s.id}`, external: false, label: "Open my session" };
  return null;
}

export type Place = "room" | "online" | "both";
export const PLACE_LABEL: Record<Place, string> = { room: "In room", online: "Online", both: "In room or online" };
export const placeOf = (mode: SessionMode): Place => (mode === "PHYSICAL" ? "room" : mode === "ONLINE" ? "online" : "both");

/** Sessions grouped by calendar day in the centre's zone, in the order given. */
export function sessionDays<T extends { startTime: Date }>(rows: T[], now: Date, tz: string): { key: string; label: string; items: T[] }[] {
  const out: { key: string; label: string; items: T[] }[] = [];
  for (const r of rows) {
    const key = dayKey(r.startTime, tz);
    let day = out.find((d) => d.key === key);
    if (!day) {
      const diff = dayDiff(r.startTime, now, tz);
      day = { key, label: diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : longDate(r.startTime, tz), items: [] };
      out.push(day);
    }
    day.items.push(r);
  }
  return out;
}

// ── Homework ──────────────────────────────────────────────────────────────────

export type HomeworkTab = "todo" | "marked";
const MARKED: HomeworkStatus[] = ["GRADED", "RETURNED"];
export const isMarked = (s: HomeworkStatus) => MARKED.includes(s);

/** ?status=GRADED (or RETURNED) → Marked; anything else (junk too) → To do. */
export const homeworkTab = (param: string | undefined): HomeworkTab => (param === "GRADED" || param === "RETURNED" ? "marked" : "todo");

export function homeworkTabCounts(list: { status: HomeworkStatus }[]): Record<HomeworkTab, number> {
  const marked = list.filter((h) => isMarked(h.status)).length;
  return { todo: list.length - marked, marked };
}

/** Multi-exercise homework opens at the first unfinished exercise; legacy rows have one exercise. */
export function nextExerciseId(h: { exercise: { id: string }; exercises: { exerciseId: string; isCompleted: boolean }[] }): string {
  return (h.exercises.find((e) => !e.isCompleted) ?? h.exercises[0])?.exerciseId ?? h.exercise.id;
}

// ── Help (ages 5–8 pick a picture) ────────────────────────────────────────────

export interface HelpPicture {
  id: "stuck" | "read" | "computer" | "finished";
  label: string;
  /** What the tutor reads. */
  message: string;
}

export const HELP_PICTURES: readonly HelpPicture[] = [
  { id: "stuck", label: "I'm stuck", message: "I'm stuck on my work." },
  { id: "read", label: "I can't read it", message: "I can't read the words." },
  { id: "computer", label: "Computer problem", message: "Something is wrong with my computer." },
  { id: "finished", label: "I've finished", message: "I've finished. What do I do next?" },
];

// ── Goals ─────────────────────────────────────────────────────────────────────

/** Ages 14+ set their own goals; younger students see the goals their tutor set with them. */
export const canCreateGoals = (tier: StudentTier) => tier === "tier3";

export interface GoalInput {
  id: string;
  goalText: string;
  category: string | null;
  targetDate: Date | null;
  isAchieved: boolean;
  achievedAt: Date | null;
}

export interface GoalRow {
  id: string;
  text: string;
  category: string | null;
  achieved: boolean;
  dueText: string | null;
  tone: "soon" | "normal" | "done";
  /** The target day as "2026-12-20" (stored as UTC midnight), for the edit form; null without one. */
  targetKey: string | null;
}

export const GOAL_CATEGORIES = ["ACADEMIC", "PERSONAL", "SKILL"] as const;
export const GOAL_TEXT_MAX = 500;
export interface GoalFields {
  goalText?: string;
  category?: string | null;
  targetDate?: Date | null;
}

/**
 * R2-7: a goal's fields from a request body. `todayKey` is today in the centre's zone ("2026-12-09"): a target date before it is
 * refused, today is fine. `create` requires the text; on an edit only the fields sent change, and an empty date clears it.
 * Dates are stored as UTC midnight of the chosen day, as before.
 */
export function goalFields(body: Record<string, unknown>, todayKey: string, create: boolean): { data: GoalFields } | { error: string } {
  const data: GoalFields = {};
  if (create || body.goalText !== undefined) {
    const text = typeof body.goalText === "string" ? body.goalText.trim() : "";
    if (!text) return { error: "Write the goal first." };
    if (text.length > GOAL_TEXT_MAX) return { error: `Keep it under ${GOAL_TEXT_MAX} characters.` };
    data.goalText = text;
  }
  if (body.targetDate !== undefined) {
    const raw = body.targetDate;
    if (raw === null || raw === "") data.targetDate = null;
    else {
      const day = typeof raw === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw) : null;
      const at = day ? new Date(Date.UTC(Number(day[1]), Number(day[2]) - 1, Number(day[3]))) : null;
      if (!day || !at || at.toISOString().slice(0, 10) !== raw) return { error: "That date isn't valid." };
      if (raw < todayKey) return { error: "Pick today or a later date." };
      data.targetDate = at;
    }
  }
  if (body.category !== undefined) {
    if (body.category === null || body.category === "") data.category = null;
    else if (typeof body.category === "string" && (GOAL_CATEGORIES as readonly string[]).includes(body.category)) data.category = body.category;
    else return { error: "Unknown kind of goal." };
  }
  return { data };
}

/** Open goals first (soonest target, undated last), then achieved ones. */
export function goalRows(goals: GoalInput[], now: Date, tz: string): GoalRow[] {
  const at = (g: GoalInput) => (g.isAchieved ? 2 : g.targetDate ? 0 : 1);
  return [...goals]
    .sort((a, b) => at(a) - at(b) || (a.targetDate?.getTime() ?? 0) - (b.targetDate?.getTime() ?? 0))
    .map((g) => {
      const targetKey = g.targetDate ? g.targetDate.toISOString().slice(0, 10) : null;
      if (g.isAchieved) return { targetKey, id: g.id, text: g.goalText, category: g.category, achieved: true, dueText: g.achievedAt ? `Achieved ${shortDay(g.achievedAt, tz)}` : "Achieved", tone: "done" };
      if (!g.targetDate) return { targetKey, id: g.id, text: g.goalText, category: g.category, achieved: false, dueText: null, tone: "normal" };
      const diff = dayDiff(g.targetDate, now, tz);
      return {
        targetKey,
        id: g.id,
        text: g.goalText,
        category: g.category,
        achieved: false,
        dueText: diff < 0 ? "Target date passed" : `By ${shortDay(g.targetDate, tz)}`,
        tone: diff < 7 ? "soon" : "normal",
      };
    });
}

// ── Catch-ups ─────────────────────────────────────────────────────────────────

export type CatchUpState = "late" | "todo" | "started" | "done";
export const CATCHUP_STATE_LABEL: Record<CatchUpState, string> = { late: "Past due", todo: "To do", started: "Started", done: "Done" };

export interface CatchUpInput {
  id: string;
  status: CatchUpStatus;
  dueDate: Date;
  completedAt: Date | null;
  session: { title: string; startTime: Date };
}

export interface CatchUpRow {
  id: string;
  title: string;
  state: CatchUpState;
  stateLabel: string;
  dueText: string;
  missedText: string;
}

/** Open catch-ups first (soonest due), finished last. Past its due date reads as late before the nightly job runs. */
export function catchUpRows(list: CatchUpInput[], now: Date, tz: string): CatchUpRow[] {
  const rows = list.map((c) => {
    const state: CatchUpState =
      c.status === "COMPLETED" ? "done" : c.status === "OVERDUE" || c.dueDate < now ? "late" : c.status === "IN_PROGRESS" ? "started" : "todo";
    return {
      id: c.id,
      title: c.session.title,
      state,
      stateLabel: CATCHUP_STATE_LABEL[state],
      dueText: state === "done" ? (c.completedAt ? `Done ${shortDay(c.completedAt, tz)}` : "Done") : state === "late" ? `Was due ${shortDay(c.dueDate, tz)}` : dueWords(c.dueDate, now, tz).text,
      missedText: `Missed ${weekdayDate(c.session.startTime, tz)}`,
    };
  });
  const due = new Map(list.map((c) => [c.id, c.dueDate.getTime()]));
  return rows.sort((a, b) => Number(a.state === "done") - Number(b.state === "done") || (due.get(a.id) ?? 0) - (due.get(b.id) ?? 0));
}

// ── Levels ────────────────────────────────────────────────────────────────────

export type LessonState = "done" | "again" | "waiting" | "next" | "todo";
export const LESSON_STATE_LABEL: Record<LessonState, string> = { done: "Mastered", again: "Needs another go", waiting: "Waiting for marking", next: "Next", todo: "Not yet" };

/** R2-1: a lesson is done only when mastered at the pass mark; marked below it (or sent back) needs another go. */
export function lessonMap<L extends { id: string; lessonNumber: number; title: string }>(
  lessons: L[],
  completions: (CompletionForMastery & { lessonId: string })[],
  passMark: number,
): (L & { state: LessonState })[] {
  const verdict = new Map(completions.map((c) => [c.lessonId, lessonVerdict(c, passMark)]));
  let nextFound = false;
  return [...lessons]
    .sort((a, b) => a.lessonNumber - b.lessonNumber)
    .map((l) => {
      const v = verdict.get(l.id) ?? null;
      let state: LessonState = v === "mastered" ? "done" : v ?? "todo";
      if (state === "todo" && !nextFound) {
        state = "next";
        nextFound = true;
      }
      return { ...l, state };
    });
}

/** What comes next on a level, plus how the latest promotion test went. */
export function promotionText(level: { promotionNext: boolean; nextText: string }, lastOutcome: PromotionOutcome | null): string {
  if (lastOutcome === "PENDING" || lastOutcome === "BORDERLINE") return `${TERMS.levelTest} done · waiting for marking`;
  const base = level.promotionNext ? `${level.nextText} · ask your tutor for the date` : level.nextText;
  if (lastOutcome === "PROMOTED" || lastOutcome === "LEVEL_SKIPPED") return `${base} · you passed your last test`;
  return base;
}
