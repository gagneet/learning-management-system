// @featuretrace:lesson-plans — LP-5c: a tutor suggests a change to a level lesson; a leader accepts it (written to the centre's copy) or declines it.
// Layer: service
// Data flow: POST /api/v1/lessons/[lessonId]/suggestions → ApprovalRequest LESSON_SUGGESTION (centre from the session) → approve route → prepareSuggestion / applySuggestion → centre copy (centre-scoped)
// Related: lib/curriculum/centre-lessons.ts
//          lib/curriculum/centre-lessons-db.ts
//          app/api/v1/lessons/[lessonId]/suggestions/route.ts
//          app/api/governance/approvals/[id]/approve/route.ts
// Tests: tests/api/lesson-suggestions.test.ts
import { prisma } from "@/lib/prisma";
import { parseCentreLessonInput, rewordQuestions, type CentreLessonInput } from "./centre-lessons";
import { copyLessonToCentre, saveCentreLesson, type SaveResult } from "./centre-lessons-db";

/** Days a suggestion waits for a decision. */
export const SUGGESTION_DAYS = 30;
export const NOTE_MAX = 500;
/** Who suggests rather than edits (decision 4, 2026-12-10: leaders edit, tutors suggest). */
export const SUGGESTERS: ReadonlySet<string> = new Set(["TEACHER", "ASSESSOR"]);

const LESSON_SELECT = {
  id: true,
  title: true,
  centreId: true,
  estimatedMinutes: true,
  assessmentAgeId: true,
  subject: true,
  lessonNumber: true,
  exercises: { where: { isActive: true }, orderBy: { sequenceOrder: "asc" as const }, take: 1, select: { questions: true } },
};

/** An active lesson the centre teaches from: a platform lesson or the centre's own (never another centre's). */
export function suggestableLesson(lessonId: string, centreId: string) {
  return prisma.ageAssessmentLesson.findFirst({ where: { id: lessonId, isActive: true, OR: [{ centreId: null }, { centreId }] }, select: LESSON_SELECT });
}

/** The note a tutor adds to a suggestion: optional, trimmed, at most NOTE_MAX characters. */
export function parseNote(note: unknown): { ok: true; note: string | null } | { ok: false; error: string } {
  if (note === undefined || note === null) return { ok: true, note: null };
  if (typeof note !== "string") return { ok: false, error: "note must be text" };
  const t = note.trim();
  return t.length > NOTE_MAX ? { ok: false, error: `note is longer than ${NOTE_MAX} characters` } : { ok: true, note: t || null };
}

export type Prepared = { ok: true; input: CentreLessonInput } | { ok: false; error: string };

/**
 * Before a leader accepts: the lesson is still in use and the suggestion still fits the lesson it would change (the
 * centre's copy if there is one, else the platform lesson the copy would be made from).
 */
export async function prepareSuggestion(approval: { resourceId: string; centreId: string; metadata: unknown }): Promise<Prepared> {
  const lesson = await suggestableLesson(approval.resourceId, approval.centreId);
  if (!lesson) return { ok: false, error: "This lesson is no longer in use, so the suggestion can't be applied. Decline it instead." };
  const target =
    lesson.centreId === null
      ? ((await prisma.ageAssessmentLesson.findFirst({
          where: { assessmentAgeId: lesson.assessmentAgeId, subject: lesson.subject, lessonNumber: lesson.lessonNumber, centreId: approval.centreId, isActive: true },
          select: LESSON_SELECT,
        })) ?? lesson)
      : lesson;
  const parsed = parseCentreLessonInput(approval.metadata, target.estimatedMinutes);
  if (!parsed.ok) return { ok: false, error: `The suggestion no longer fits the lesson: ${parsed.errors.join("; ")}` };
  if (parsed.input.quickCheck) {
    const check = target.exercises[0];
    const r = check ? rewordQuestions(check.questions, parsed.input.quickCheck) : { ok: false as const, errors: ["the lesson has no Quick Check"] };
    if (!r.ok) return { ok: false, error: `The suggestion no longer fits the lesson: ${r.errors.join("; ")}` };
  }
  return { ok: true, input: parsed.input };
}

export interface Applied {
  /** The lesson written: the centre's copy. */
  lessonId: string;
  /** Set when accepting made the copy (from this platform lesson). */
  copiedFrom: string | null;
  save: SaveResult;
}

/** Accepting: writes the suggestion to the centre's copy, copying the platform lesson first when the centre has none. */
export async function applySuggestion(lessonId: string, centreId: string, input: CentreLessonInput): Promise<Applied | null> {
  const lesson = await suggestableLesson(lessonId, centreId);
  if (!lesson) return null;
  let target = lesson.id;
  let copiedFrom: string | null = null;
  if (lesson.centreId === null) {
    const copy = await copyLessonToCentre(lesson.id, centreId);
    if (copy.status === 404) return null;
    target = copy.lessonId; // 409: the centre already has its copy, which is the one to change
    if (copy.status === 201) copiedFrom = lesson.id;
  }
  return { lessonId: target, copiedFrom, save: await saveCentreLesson(target, centreId, input) };
}
