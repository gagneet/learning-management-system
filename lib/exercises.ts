// @featuretrace:exercise-ownership — Which centre owns an exercise, and who may use it.
// @featuretrace:exercise-item-check — checkOneAnswer grades one item for the player's Check button, verdict only.
// Layer: service
// Data flow: exercise routes/pages → EXERCISE_OWNER_SELECT → canUseExercise (centre-scoped)
// Related: app/api/v1/exercises/[id]/route.ts
//          app/dashboard/student/exercises/[id]/page.tsx
//          app/api/academic/homework/route.ts
//          app/api/v1/lessons/[lessonId]/route.ts
// Tests: tests/api/exercise-ownership.test.ts
/**
 * Exercise answer-key handling and auto-grading, shared by the submit API and
 * the student player page.
 *
 * Stored shapes:
 *   questions:       [{ question, options?, type?, ...answer-key fields }]
 *   expectedAnswers: [{ questionIndex?, answer | correctOption | correctAnswer,
 *                       acceptableVariants?, tolerance?, points? }]
 *   student answers: [{ questionIndex, selectedOption? , answer? }]
 */

import type { Prisma } from "@prisma/client";

/** Select this on an exercise to resolve its owner. */
export const EXERCISE_OWNER_SELECT = {
  lesson: {
    select: {
      title: true,
      module: { select: { course: { select: { centerId: true } } } },
      unit: { select: { course: { select: { centerId: true } } } },
    },
  },
  ageLesson: { select: { title: true, centreId: true } },
} satisfies Prisma.ExerciseSelect;
export type ExerciseOwner = Prisma.ExerciseGetPayload<{ select: typeof EXERCISE_OWNER_SELECT }>;

/** The owning centre id, "PLATFORM" for platform curriculum, or null when nothing owns it. */
export function exerciseOwnerCentre(e: ExerciseOwner): string | "PLATFORM" | null {
  if (e.ageLesson) return e.ageLesson.centreId ?? "PLATFORM";
  return e.lesson?.module?.course?.centerId ?? e.lesson?.unit?.course?.centerId ?? null;
}

/** Platform exercises are open to every centre; centre-owned ones to that centre; orphans to SUPER_ADMIN only. */
export function canUseExercise(user: { role: string; centerId?: string | null }, e: ExerciseOwner): boolean {
  if (user.role === "SUPER_ADMIN") return true;
  const owner = exerciseOwnerCentre(e);
  return owner === "PLATFORM" || (owner !== null && owner === user.centerId);
}

/**
 * Why these exercises can't be attached to a level lesson owned by `lessonCentreId` (null = platform), or null if
 * they can. An exercise belongs to one level lesson, so attaching moves it: it may only move within its owner scope.
 */
export function exerciseLinkError(lessonCentreId: string | null, exercises: ExerciseOwner[]): string | null {
  for (const e of exercises) {
    const owner = exerciseOwnerCentre(e);
    if (owner === (lessonCentreId ?? "PLATFORM")) continue;
    // Only platform lessons (SUPER_ADMIN-edited) may adopt an ownerless exercise: it may hold another centre's content.
    if (owner === null) {
      if (lessonCentreId === null) continue;
      return "Exercises without an owner can only be attached to platform lessons";
    }
    return owner === "PLATFORM"
      ? "Platform exercises can't be moved into a centre lesson; copy them instead"
      : "Exercises from another centre can't be attached to this lesson";
  }
  return null;
}

/** Replace a level lesson's exercise list (validated by exerciseLinkError). Returns an error message or null. */
export async function setLessonExercises(
  db: Prisma.TransactionClient,
  lesson: { id: string; centreId: string | null },
  ids: string[],
): Promise<string | null> {
  const unique = [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
  const found = await db.exercise.findMany({ where: { id: { in: unique } }, select: EXERCISE_OWNER_SELECT });
  if (found.length !== unique.length) return "One or more exercises do not exist";
  const error = exerciseLinkError(lesson.centreId, found);
  if (error) return error;
  await db.ageAssessmentLesson.update({ where: { id: lesson.id }, data: { exercises: { set: unique.map((id) => ({ id })) } } });
  return null;
}

/** Query form of canUseExercise for a centre (keep the two in step). */
export function usableExerciseWhere(centreId: string): Prisma.ExerciseWhereInput {
  return {
    OR: [
      { ageLesson: { OR: [{ centreId }, { centreId: null }] } },
      {
        ageLessonId: null,
        lesson: { OR: [{ module: { course: { centerId: centreId } } }, { unit: { course: { centerId: centreId } } }] },
      },
    ],
  };
}

export function exerciseLessonTitle(e: ExerciseOwner): string {
  return e.ageLesson?.title ?? e.lesson?.title ?? "Practice";
}

/** Fields that reveal the answer and must never reach a student or parent. */
const ANSWER_KEY_FIELDS = [
  "correctIndex",
  "correctOption",
  "correctAnswer",
  "answer",
  "answers",
  "acceptableVariants",
  "tolerance",
  "explanation",
  // Hints are answer-key material until the player hands them out one wrong try at a time (R2-8).
  "hint",
  "hints",
];

export type PublicQuestion = { question: string; options?: string[]; type?: string; [k: string]: unknown };

/** Questions with every answer-key field removed. */
export function publicQuestions(questions: unknown): PublicQuestion[] {
  if (!Array.isArray(questions)) return [];
  return questions.map((q) => {
    const copy: Record<string, unknown> = { ...(q as Record<string, unknown>) };
    for (const field of ANSWER_KEY_FIELDS) delete copy[field];
    return { ...copy, question: String(copy.question ?? "") } as PublicQuestion;
  });
}

export type StudentAnswer = { questionIndex?: number; selectedOption?: number | string; answer?: unknown };

type ExpectedAnswer = {
  questionIndex?: number;
  answer?: unknown;
  correctOption?: unknown;
  correctAnswer?: unknown;
  acceptableVariants?: unknown[];
  tolerance?: number;
  points?: number;
};

export const AUTO_GRADABLE_TYPES = ["MULTIPLE_CHOICE", "FILL_IN_BLANK", "NUMERICAL"];

const isBlank = (v: unknown) => v === undefined || v === null || String(v).trim() === "";
const norm = (v: unknown) => String(v).trim().toLowerCase();

/** Parses decimals ("0.75") and simple fractions ("3/4"); NaN otherwise. */
export function parseNumber(v: unknown): number {
  const s = String(v ?? "").trim();
  const frac = /^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(s);
  if (frac) return Number(frac[2]) === 0 ? NaN : Number(frac[1]) / Number(frac[2]);
  return s === "" ? NaN : Number(s);
}

const answerKey = (e: ExpectedAnswer): unknown => e.answer ?? e.correctOption ?? e.correctAnswer;

/** One answer against its key; false when blank, unanswered or the type isn't auto-gradable. */
function isCorrect(exerciseType: string, e: ExpectedAnswer, a: StudentAnswer | undefined): boolean {
  const key = answerKey(e);
  if (!a || isBlank(key)) return false;
  if (exerciseType === "MULTIPLE_CHOICE") {
    const chosen = a.selectedOption ?? a.answer;
    return !isBlank(chosen) && Number(chosen) === Number(key);
  }
  if (exerciseType === "FILL_IN_BLANK") {
    return !isBlank(a.answer) && [key, ...(e.acceptableVariants ?? [])].map(norm).includes(norm(a.answer));
  }
  if (exerciseType === "NUMERICAL") {
    const got = parseNumber(a.answer);
    const want = parseNumber(key);
    return Number.isFinite(got) && Number.isFinite(want) && Math.abs(got - want) <= (e.tolerance ?? 0.01);
  }
  return false;
}

/**
 * Score answers against the key. Each question is worth `points` if set,
 * otherwise an equal share of maxScore. Answers are matched by questionIndex
 * (falling back to array position). Returns a score rounded to 2 dp.
 */
export function gradeAnswers(
  exerciseType: string,
  expectedAnswers: unknown,
  answers: StudentAnswer[],
  maxScore: number
): number {
  if (!Array.isArray(expectedAnswers) || expectedAnswers.length === 0) return 0;
  const expected = expectedAnswers as ExpectedAnswer[];
  const share = maxScore / expected.length;
  const byIndex = new Map(answers.map((a, i) => [a?.questionIndex ?? i, a]));

  let score = 0;
  expected.forEach((e, i) => {
    if (isCorrect(exerciseType, e, byIndex.get(e.questionIndex ?? i))) score += e.points ?? share;
  });

  // Explicit per-question points can add up to more than maxScore; never exceed it.
  return Math.round(Math.min(score, maxScore) * 100) / 100;
}

export interface ItemCheck {
  /** false when the type isn't auto-graded or this item has no key: the tutor marks it. */
  gradable: boolean;
  correct: boolean | null;
  /** The author's explanation, only once the item is right (before that it could give the answer away). */
  explanation: string | null;
}

/**
 * Grade ONE item through gradeAnswers, for the player's Check button. Returns only the verdict (and, when right,
 * the explanation), never the key. Per-question points are ignored: this is right/wrong, not a score.
 */
export function checkOneAnswer(
  exercise: { exerciseType: string; questions: unknown; expectedAnswers: unknown },
  questionIndex: number,
  answer: StudentAnswer,
): ItemCheck {
  const none: ItemCheck = { gradable: false, correct: null, explanation: null };
  if (!AUTO_GRADABLE_TYPES.includes(exercise.exerciseType) || !Array.isArray(exercise.expectedAnswers)) return none;
  const expected = (exercise.expectedAnswers as ExpectedAnswer[]).find((e, i) => (e?.questionIndex ?? i) === questionIndex);
  if (!expected || isBlank(answerKey(expected))) return none;

  const correct =
    gradeAnswers(exercise.exerciseType, [{ ...expected, questionIndex, points: 1 }], [{ ...answer, questionIndex }], 1) === 1;
  if (!correct) return { gradable: true, correct: false, explanation: null };

  const question = Array.isArray(exercise.questions) ? (exercise.questions[questionIndex] as Record<string, unknown> | undefined) : undefined;
  const raw = (expected as Record<string, unknown>).explanation ?? question?.explanation;
  return { gradable: true, correct: true, explanation: isBlank(raw) ? null : String(raw) };
}

/** R2-8: how many wrong tries a question has had in an attempt, and whether its answer has been shown. */
export interface ItemSupport {
  questionIndex: number;
  wrong: number;
  shown: boolean;
}

/** The stored support row for a question; undefined when there is none or it is malformed. */
export function supportFor(stored: unknown, questionIndex: number): ItemSupport | undefined {
  if (!Array.isArray(stored)) return undefined;
  const row = (stored as Partial<ItemSupport>[]).find((r) => r?.questionIndex === questionIndex);
  if (!row || typeof row.wrong !== "number" || !Number.isInteger(row.wrong) || row.wrong < 0) return undefined;
  return { questionIndex, wrong: row.wrong, shown: row.shown === true };
}

/** The stored list with one question's row replaced or added, in question order. */
export function withSupport(stored: unknown, row: ItemSupport): ItemSupport[] {
  const rest = (Array.isArray(stored) ? (stored as Partial<ItemSupport>[]) : [])
    .map((r) => (typeof r?.questionIndex === "number" ? supportFor(stored, r.questionIndex) : undefined))
    .filter((r): r is ItemSupport => r !== undefined && r.questionIndex !== row.questionIndex);
  return [...rest, row].sort((a, b) => a.questionIndex - b.questionIndex);
}

/**
 * R2-8 item 3: what the student and the tutor read about a question's tries after hand-in. Null when it was right first
 * time (that run looks as it always did). A shown answer counts the wrong tries; otherwise the last answer is one more try.
 */
export function triesText(row: ItemSupport | undefined): string | null {
  if (!row || (row.wrong === 0 && !row.shown)) return null;
  if (row.shown) return `${row.wrong} ${row.wrong === 1 ? "try" : "tries"} · answer shown`;
  return `${row.wrong + 1} tries`;
}

/** R2-8: a resumed attempt picks up where it left off: wrong tries per question and the questions whose answer was shown. */
export function resumedSupport(stored: unknown): { tries: Record<number, number>; shown: number[] } {
  const rows = Array.isArray(stored)
    ? (stored as Partial<ItemSupport>[]).map((r) => (typeof r?.questionIndex === "number" ? supportFor(stored, r.questionIndex) : undefined))
    : [];
  const ok = rows.filter((r): r is ItemSupport => r !== undefined);
  return { tries: Object.fromEntries(ok.map((r) => [r.questionIndex, r.wrong])), shown: ok.filter((r) => r.shown).map((r) => r.questionIndex) };
}

/** Wrong tries before the answer is shown: three, or fewer when a multiple-choice question would run out of options. */
export function revealAfter(question: unknown): number {
  const options = (question as { options?: unknown } | undefined)?.options;
  return Array.isArray(options) ? Math.max(1, Math.min(3, options.length - 1)) : 3;
}

export interface SupportedCheck extends ItemCheck {
  /** Not an answer at all (text in a number box): tell the student, count nothing. */
  invalid: boolean;
  wrongTries: number;
  /** The author's hint for this wrong try; null when there is none (the player then gives a strategy). */
  hint: string | null;
  /** Set once the tries run out: the answer and the worked solution. The only path by which a key reaches a student early. */
  shown: { answer: string; explanation: string | null } | null;
}

/**
 * R2-8: check one item and decide what help it earns. Wrong try n gets the author's nth hint; when the tries run out
 * the answer is shown and the question counts as "needed help". Text in a number box is not a try. The score is
 * untouched: this only shapes feedback and what is recorded for the tutor.
 */
export function checkWithSupport(
  exercise: { exerciseType: string; questions: unknown; expectedAnswers: unknown },
  questionIndex: number,
  answer: StudentAnswer,
  prior: ItemSupport | undefined,
): SupportedCheck {
  const wrongSoFar = prior?.wrong ?? 0;
  const question = Array.isArray(exercise.questions) ? (exercise.questions[questionIndex] as Record<string, unknown> | undefined) : undefined;
  const expected = Array.isArray(exercise.expectedAnswers)
    ? (exercise.expectedAnswers as ExpectedAnswer[]).find((e, i) => (e?.questionIndex ?? i) === questionIndex)
    : undefined;
  const gradable = AUTO_GRADABLE_TYPES.includes(exercise.exerciseType) && expected !== undefined && !isBlank(answerKey(expected));
  if (!gradable) return { ...checkOneAnswer(exercise, questionIndex, answer), invalid: false, wrongTries: wrongSoFar, hint: null, shown: null };

  const rawWhy = (expected as Record<string, unknown>).explanation ?? question?.explanation;
  const why = typeof rawWhy === "string" && rawWhy.trim() ? rawWhy : null;
  const reveal = (): SupportedCheck["shown"] => {
    const key = answerKey(expected);
    const options = Array.isArray(question?.options) ? (question.options as unknown[]).map(String) : null;
    return { answer: exercise.exerciseType === "MULTIPLE_CHOICE" && options ? (options[Number(key)] ?? String(key)) : String(key), explanation: why };
  };
  if (prior?.shown) return { gradable: true, correct: false, explanation: null, invalid: false, wrongTries: wrongSoFar, hint: null, shown: reveal() };
  if (exercise.exerciseType === "NUMERICAL" && !Number.isFinite(parseNumber(answer.answer))) {
    return { gradable: true, correct: null, explanation: null, invalid: true, wrongTries: wrongSoFar, hint: null, shown: null };
  }

  const base = checkOneAnswer(exercise, questionIndex, answer);
  if (base.correct) return { ...base, invalid: false, wrongTries: wrongSoFar, hint: null, shown: null };

  const wrongTries = wrongSoFar + 1;
  if (wrongTries >= revealAfter(question)) return { gradable: true, correct: false, explanation: null, invalid: false, wrongTries, hint: null, shown: reveal() };
  const hints = Array.isArray(question?.hints) ? (question.hints as unknown[]) : [question?.hint];
  const hint = hints[wrongTries - 1];
  return { gradable: true, correct: false, explanation: null, invalid: false, wrongTries, hint: typeof hint === "string" && hint.trim() ? hint : null, shown: null };
}

export interface AnswerReview {
  question: string;
  /** What the student answered (option text for multiple choice); "" when unanswered. */
  given: string;
  /** The key's answer; "" when there is no key (the tutor judges). */
  expected: string;
  /** null = not auto-gradable, the tutor decides. */
  correct: boolean | null;
  /** R2-8: "3 tries · answer shown"; null when right first time or not recorded. */
  tries: string | null;
}

/** Staff-only: each question with the student's answer, the key and the verdict (never send to students). */
export function reviewAnswers(
  exercise: { exerciseType: string; questions: unknown; expectedAnswers: unknown },
  answers: unknown,
  /** ExerciseAttempt.itemSupport (R2-8). */
  support?: unknown,
): AnswerReview[] {
  const questions = Array.isArray(exercise.questions) ? (exercise.questions as { question?: unknown; options?: unknown }[]) : [];
  const expected = Array.isArray(exercise.expectedAnswers) ? (exercise.expectedAnswers as ExpectedAnswer[]) : [];
  const given = Array.isArray(answers) ? (answers as StudentAnswer[]) : [];
  const byIndex = new Map(given.map((a, i) => [a?.questionIndex ?? i, a]));
  const keyFor = new Map(expected.map((e, i) => [e.questionIndex ?? i, e]));
  const gradable = AUTO_GRADABLE_TYPES.includes(exercise.exerciseType);

  return questions.map((q, i) => {
    const options = Array.isArray(q.options) ? q.options.map(String) : null;
    const show = (v: unknown): string => {
      if (isBlank(v)) return "";
      return exercise.exerciseType === "MULTIPLE_CHOICE" && options ? (options[Number(v)] ?? String(v)) : String(v);
    };
    const a = byIndex.get(i);
    const e = keyFor.get(i);
    return {
      question: String(q.question ?? ""),
      given: show(a?.selectedOption ?? a?.answer),
      expected: e ? show(answerKey(e)) : "",
      correct: gradable && e ? isCorrect(exercise.exerciseType, e, a) : null,
      tries: triesText(supportFor(support, i)),
    };
  });
}
