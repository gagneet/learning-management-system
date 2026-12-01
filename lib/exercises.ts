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
    const a = byIndex.get(e.questionIndex ?? i);
    if (!a) return;
    const key = e.answer ?? e.correctOption ?? e.correctAnswer;
    if (isBlank(key)) return;

    let correct = false;
    if (exerciseType === "MULTIPLE_CHOICE") {
      const chosen = a.selectedOption ?? a.answer;
      correct = !isBlank(chosen) && Number(chosen) === Number(key);
    } else if (exerciseType === "FILL_IN_BLANK") {
      correct =
        !isBlank(a.answer) &&
        [key, ...(e.acceptableVariants ?? [])].map(norm).includes(norm(a.answer));
    } else if (exerciseType === "NUMERICAL") {
      const got = parseNumber(a.answer);
      const want = parseNumber(key);
      correct = Number.isFinite(got) && Number.isFinite(want) && Math.abs(got - want) <= (e.tolerance ?? 0.01);
    }
    if (correct) score += e.points ?? share;
  });

  // Explicit per-question points can add up to more than maxScore; never exceed it.
  return Math.round(Math.min(score, maxScore) * 100) / 100;
}
