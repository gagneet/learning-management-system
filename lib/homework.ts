// @featuretrace:homework-assign — AUD-ui-1: the assign-homework request (students, ordered exercises, due day, note) and its due time.
// Layer: domain
// Data flow: POST /api/v1/homework body → homeworkFields (todayKey in the centre's zone) → homeworkDueAt → HomeworkAssignment.dueDate (centre-scoped)
// Related: app/api/v1/homework/route.ts
//          app/dashboard/tutor/homework/new/AssignHomeworkForm.tsx
// Tests: tests/api/homework-assign.test.ts
import { zonedTimeToUtc } from "@/lib/academic/timezone";

export const HOMEWORK_MAX_STUDENTS = 30;
export const HOMEWORK_MAX_EXERCISES = 10;
export const HOMEWORK_NOTE_MAX = 1000;

export interface HomeworkFields {
  studentIds: string[];
  /** In the order the student does them. */
  exerciseIds: string[];
  /** "2026-12-14", a day in the centre's zone. */
  dueKey: string;
  notes: string | null;
}

const ids = (v: unknown): string[] | null =>
  Array.isArray(v) && v.every((x) => typeof x === "string" && x.length > 0 && x.length <= 40) ? [...new Set(v as string[])] : null;

/** Validates an assign-homework body. `todayKey` is today in the centre's zone: an earlier due day is refused, today is fine. */
export function homeworkFields(body: Record<string, unknown>, todayKey: string): { data: HomeworkFields } | { error: string } {
  const studentIds = ids(body.studentIds);
  if (!studentIds?.length) return { error: "Pick at least one student." };
  if (studentIds.length > HOMEWORK_MAX_STUDENTS) return { error: `Pick up to ${HOMEWORK_MAX_STUDENTS} students at a time.` };
  const exerciseIds = ids(body.exerciseIds);
  if (!exerciseIds?.length) return { error: "Pick at least one exercise." };
  if (exerciseIds.length > HOMEWORK_MAX_EXERCISES) return { error: `Pick up to ${HOMEWORK_MAX_EXERCISES} exercises.` };

  const raw = body.dueDate;
  const day = typeof raw === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw) : null;
  if (!day || new Date(Date.UTC(+day[1], +day[2] - 1, +day[3])).toISOString().slice(0, 10) !== raw) return { error: "That date isn't valid." };
  if (raw < todayKey) return { error: "Pick today or a later day." };

  const notes = typeof body.notes === "string" ? body.notes.trim() : "";
  if (notes.length > HOMEWORK_NOTE_MAX) return { error: "Keep the note under 1,000 characters." };
  return { data: { studentIds, exerciseIds, dueKey: raw, notes: notes || null } };
}

/** 23:59 on that day in the centre's zone: homework is due by the end of the chosen day. */
export function homeworkDueAt(dueKey: string, timeZone: string): Date {
  return zonedTimeToUtc(+dueKey.slice(0, 4), +dueKey.slice(5, 7) - 1, +dueKey.slice(8, 10), 23, 59, timeZone);
}
