// @featuretrace:level-test-edit — Edit a Level Test: super admin for the platform test, centre leaders for their centre's copy.
// Layer: domain
// Data flow: POST body → validateLevelTestCreate, PATCH body → validateLevelTestEdit (well-formed questions, no hint/explanation, pass mark, time limit) → route (centre-scoped)
// Related: app/api/v1/promotion-tests/[id]/route.ts
//          app/admin/assessments/[levelId]/LevelTestEditForm.tsx
// Tests: tests/api/level-test-edit.test.ts
import type { Prisma, TuitionSubject } from "@prisma/client";

/** Subjects a Level Test can be for (the `TuitionSubject` enum; listed here so the client form needs no Prisma runtime). */
export const TEST_SUBJECTS = ["ENGLISH", "MATHEMATICS", "SCIENCE", "STEM", "READING", "WRITING"] as const satisfies readonly TuitionSubject[];

/** The fields of a Level Test an edit may change. */
export type LevelTestPatch = Partial<
  Pick<
    Prisma.AgePromotionTestUncheckedCreateInput,
    "title" | "description" | "questions" | "totalMarks" | "passingScore" | "excellenceScore" | "timeLimit" | "isAutoGraded" | "isActive"
  >
>;

const EDITABLE = new Set(["title", "description", "questions", "totalMarks", "passingScore", "excellenceScore", "timeLimit", "isAutoGraded", "isActive"]);
/** Students can read a Level Test's questions, so these answer-key fields may never be on one (Skill Map rule). */
const FORBIDDEN_ON_TEST = ["hint", "hints", "explanation"];
/** Fields that decide a result: they can't change while an attempt at the test waits to be marked. */
export const RESULT_FIELDS = ["questions", "totalMarks", "passingScore", "excellenceScore"] as const;
export const MAX_TIME_LIMIT = 300;
const MAX_QUESTIONS = 200;

const isInt = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

/** Why a question list can't be saved, or null when every question is well-formed. */
export function questionsError(questions: unknown): string | null {
  if (!Array.isArray(questions) || questions.length === 0) return "A Level Test needs at least one question.";
  if (questions.length > MAX_QUESTIONS) return `A Level Test can have at most ${MAX_QUESTIONS} questions.`;
  const ids = new Set<string>();
  for (const [i, raw] of questions.entries()) {
    const n = i + 1;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return `Question ${n} is not a question.`;
    const q = raw as Record<string, unknown>;
    const banned = FORBIDDEN_ON_TEST.find((f) => f in q);
    if (banned) return `Question ${n} has a ${banned}. Students can read a Level Test, so it can't carry hints or worked answers.`;
    if (!nonEmpty(q.id)) return `Question ${n} needs an id.`;
    if (ids.has(q.id)) return `Two questions have the id "${q.id}".`;
    ids.add(q.id);
    if (!nonEmpty(q.text)) return `Question ${n} needs its text.`;
    if (q.marks !== undefined && !isInt(q.marks, 1, 100)) return `Question ${n}: marks must be a whole number from 1 to 100.`;
    if (q.options !== undefined && (!Array.isArray(q.options) || q.options.length < 2 || !q.options.every(nonEmpty))) {
      return `Question ${n}: a multiple-choice question needs at least two options, none blank.`;
    }
    if (q.type === "MULTIPLE_CHOICE" && q.options === undefined) return `Question ${n}: a multiple-choice question needs its options.`;
    const key = q.correctAnswer;
    if (key !== undefined && key !== null && typeof key !== "string" && typeof key !== "number") {
      return `Question ${n}: the answer must be text or a number.`;
    }
    // The marker compares text, so a number answer is checked as its text.
    if (Array.isArray(q.options) && key !== undefined && key !== null && key !== "" && !(q.options as string[]).includes(String(key))) {
      return `Question ${n}: the answer must be one of its options.`;
    }
  }
  return null;
}

/** Total marks of a question list (a question without marks is worth 1, as the marker counts it). */
export function marksOf(questions: Prisma.InputJsonValue): number {
  return (questions as { marks?: number }[]).reduce((sum, q) => sum + (q.marks ?? 1), 0);
}

/**
 * Checks a PATCH body against the test it changes. Total marks always equal the questions' marks, and the
 * excellence mark is never under the pass mark (checked against the current value of whichever is not sent).
 */
export function validateLevelTestEdit(
  body: unknown,
  current: { passingScore: number; excellenceScore: number; questions: Prisma.JsonValue },
): { data: LevelTestPatch } | { error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "Send the changes as a JSON object." };
  const b = body as Record<string, unknown>;
  const unknownKey = Object.keys(b).find((k) => !EDITABLE.has(k));
  if (unknownKey) return { error: `"${unknownKey}" can't be changed here.` };

  const data: LevelTestPatch = {};
  if (b.title !== undefined) {
    if (!nonEmpty(b.title) || b.title.length > 200) return { error: "The title must be 1 to 200 characters." };
    data.title = b.title.trim();
  }
  if (b.description !== undefined) {
    if (b.description !== null && typeof b.description !== "string") return { error: "The description must be text." };
    data.description = b.description?.trim() || null;
  }
  if (b.questions !== undefined) {
    const error = questionsError(b.questions);
    if (error) return { error };
    data.questions = b.questions as Prisma.InputJsonValue;
    data.totalMarks = marksOf(data.questions);
  }
  if (b.totalMarks !== undefined) {
    const expected = data.totalMarks ?? (Array.isArray(current.questions) ? marksOf(current.questions as Prisma.InputJsonValue) : undefined);
    if (b.totalMarks !== expected) return { error: "Total marks come from the questions' marks. Change the marks on the questions instead." };
    data.totalMarks = expected;
  }
  if (b.passingScore !== undefined) {
    if (!isInt(b.passingScore, 1, 100)) return { error: "The pass mark must be a whole number from 1 to 100." };
    data.passingScore = b.passingScore;
  }
  if (b.excellenceScore !== undefined) {
    if (!isInt(b.excellenceScore, 1, 100)) return { error: "The excellence mark must be a whole number from 1 to 100." };
    data.excellenceScore = b.excellenceScore;
  }
  if ((data.excellenceScore ?? current.excellenceScore) < (data.passingScore ?? current.passingScore)) {
    return { error: "The excellence mark can't be under the pass mark." };
  }
  if (b.timeLimit !== undefined) {
    if (!isInt(b.timeLimit, 1, MAX_TIME_LIMIT)) return { error: `The time limit must be a whole number of minutes from 1 to ${MAX_TIME_LIMIT}.` };
    data.timeLimit = b.timeLimit;
  }
  for (const flag of ["isAutoGraded", "isActive"] as const) {
    if (b[flag] === undefined) continue;
    if (typeof b[flag] !== "boolean") return { error: `${flag} must be true or false.` };
    data[flag] = b[flag];
  }
  if (Object.keys(data).length === 0) return { error: "Nothing to change." };
  return { data };
}

/** True when the edit changes something that decides a result. */
export const changesResult = (patch: LevelTestPatch): boolean => RESULT_FIELDS.some((f) => patch[f] !== undefined);

/** A new Level Test: the level and subject, plus every field an edit may set (defaults as the schema's). */
export type LevelTestCreate = LevelTestPatch &
  Pick<Prisma.AgePromotionTestUncheckedCreateInput, "assessmentAgeId" | "subject" | "title" | "questions" | "totalMarks">;

const CREATE_DEFAULTS = { passingScore: 70, excellenceScore: 90, timeLimit: 60, isAutoGraded: false, isActive: true };

/**
 * Checks a POST body for a new Level Test with the same rules as an edit (AUD-logic-4): title and at least one
 * well-formed question required, no hint or worked answer, total marks from the questions. Ownership is not in the
 * body: the route takes it from the session.
 */
export function validateLevelTestCreate(body: unknown): { data: LevelTestCreate } | { error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "Send the test as a JSON object." };
  const { assessmentAgeId, subject, ...fields } = body as Record<string, unknown>;
  if (!nonEmpty(assessmentAgeId)) return { error: "Choose the level the test is for." };
  if (!TEST_SUBJECTS.includes(subject as TuitionSubject)) return { error: `Choose a subject: ${TEST_SUBJECTS.join(", ")}.` };
  if (fields.title === undefined) return { error: "The title must be 1 to 200 characters." };
  if (fields.questions === undefined) return { error: questionsError(undefined) as string };
  const checked = validateLevelTestEdit(fields, { ...CREATE_DEFAULTS, questions: null });
  if ("error" in checked) return checked;
  const { title, questions, totalMarks } = checked.data;
  return {
    data: {
      ...CREATE_DEFAULTS,
      description: null,
      ...checked.data,
      assessmentAgeId,
      subject: subject as TuitionSubject,
      title: title as string,
      questions: questions as Prisma.InputJsonValue,
      totalMarks: totalMarks as number,
    },
  };
}
