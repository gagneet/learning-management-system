// @featuretrace:skill-map — Papers built from the Skill Map: Starting Point Checks (two forms) and Level Tests, and how a check is scored.
// Layer: domain
// Data flow: ALL_STEPS → startingPointCheck / levelTest → seed (StartingPointCheck, AgePromotionTest); scoreStartingPoint ← tutor's marks (global)
// Related: lib/curriculum/index.ts
//          prisma/seed-curriculum.ts
// Tests: tests/api/skill-map.test.ts
import { ALL_STEPS } from "./index";
import { codeOf, stepsFor, type Item, type StepDef } from "./skill-map";
import { paperCode, TERMS, yearLabel, type SkillSubject } from "./terms";

export interface PaperQuestion {
  id: string;
  text: string;
  type: "NUMERICAL" | "MULTIPLE_CHOICE";
  options?: string[];
  /** The number as text, or the text of the right option (the Level Test marker compares text). */
  correctAnswer: string;
  marks: number;
  /** The step this question tests, so a result can point at a rung of a ladder. */
  stepCode: string;
  curriculumCode: string;
  bloomsLevel: string;
}

/** Staff-only extras on a Starting Point Check question. */
export interface CheckQuestion extends PaperQuestion {
  hint: string;
  explanation: string;
  /** A text to read before this question (first question of a reading step). */
  passage?: string;
}

export interface Paper<Q extends PaperQuestion = PaperQuestion> {
  code: string;
  subject: SkillSubject;
  year: number;
  title: string;
  instructions: string;
  questions: Q[];
  totalMarks: number;
  /** Minutes. */
  timeLimit: number;
}

const VARIANT = { A: 1, B: 2, LEVEL_TEST: 3 } as const;
const PER_STEP = 2;

const answerText = (i: Item): string => (i.options ? i.options[i.answer] : String(i.answer));

function question(step: StepDef, item: Item, n: number): PaperQuestion {
  return {
    id: `q${n}`,
    text: item.question,
    type: item.options ? "MULTIPLE_CHOICE" : "NUMERICAL",
    ...(item.options ? { options: item.options } : {}),
    correctAnswer: answerText(item),
    marks: 1,
    stepCode: codeOf(step),
    curriculumCode: step.codes[0],
    bloomsLevel: "Application",
  };
}

/**
 * The short mixed paper that shows where a new student should start: two questions from every step of the year.
 * Forms A and B test the same steps with different questions, so a student can be checked again later.
 */
export function startingPointCheck(subject: SkillSubject, year: number, form: "A" | "B"): Paper<CheckQuestion> {
  let n = 0;
  const questions = stepsFor(ALL_STEPS, subject, year).flatMap((step) =>
    step.items(VARIANT[form]).slice(0, PER_STEP).map((item, i): CheckQuestion => ({
      ...question(step, item, ++n),
      hint: item.hint,
      explanation: item.explanation,
      ...(step.passage && i === 0 ? { passage: step.passage } : {}),
    })),
  );
  return {
    code: paperCode("SPC", subject, year, form),
    subject, year,
    title: `${TERMS.startingPoint}: ${subject === "ENGLISH" ? "English" : "Mathematics"}, ${yearLabel(year)}, Form ${form}`,
    instructions: `Give the paper for the year the student is in. If they score under ${Math.round(START_BELOW * 100)}%, give the year below; if they score ${Math.round(TRY_ABOVE * 100)}% or more, give the year above. No calculator before Year 7.`,
    questions,
    totalMarks: questions.length,
    timeLimit: Math.max(15, Math.round(questions.length * (year <= 2 ? 1.5 : 2))),
  };
}

/**
 * The test at the end of a level: questions from every step of the year, with no hints or worked answers on them
 * because students can read a test's questions. Numeric questions are kept to whole-number answers, since the
 * marker compares the typed text with the key.
 */
export function levelTest(subject: SkillSubject, year: number): Paper {
  let n = 0;
  const questions = stepsFor(ALL_STEPS, subject, year).flatMap((step) =>
    step.items(VARIANT.LEVEL_TEST).filter((i) => i.options || Number.isInteger(i.answer)).slice(0, PER_STEP).map((item, i) => {
      const q = question(step, item, ++n);
      // A test question is only its text, so a reading step's passage travels in the first of its questions.
      return step.passage && i === 0 ? { ...q, text: `Read this text, then answer this question and the next one.\n\n${step.passage}\n\n${q.text}` } : q;
    }),
  );
  return {
    code: paperCode("LT", subject, year),
    subject, year,
    title: `${TERMS.levelTest}: ${subject === "ENGLISH" ? "English" : "Mathematics"}, ${yearLabel(year)}`,
    instructions: "Answer every question. For number answers, type digits only.",
    questions,
    totalMarks: questions.length,
    timeLimit: Math.max(20, questions.length * 2),
  };
}

/** Under this share of marks, start the student on the year below. */
export const START_BELOW = 0.4;
/** At or over this share, try the paper for the year above before placing. */
export const TRY_ABOVE = 0.85;

export interface StartingPointResult {
  score: number;
  total: number;
  /** 0–100, whole number. */
  percent: number;
  /** Per step: how many of its questions were right. */
  steps: { stepCode: string; correct: number; total: number }[];
  /** Steps with no question right: where teaching should begin. */
  gaps: string[];
  /** Steps with every question right. */
  secure: string[];
  recommendation: "START_BELOW" | "START_HERE" | "TRY_ABOVE";
}

const same = (given: string, key: string): boolean => {
  const a = given.trim().toLowerCase();
  const b = key.trim().toLowerCase();
  if (a === b) return true;
  const [x, y] = [Number(a), Number(b)];
  return a !== "" && Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= 0.01;
};

/**
 * Marks a Starting Point Check from the answers given (question id → what the student wrote or chose) and says
 * where to start. A blank or missing answer is wrong. The gaps list is in teaching order.
 */
export function scoreStartingPoint(paper: Paper, answers: Readonly<Record<string, string>>): StartingPointResult {
  const steps: StartingPointResult["steps"] = [];
  for (const q of paper.questions) {
    let row = steps.find((s) => s.stepCode === q.stepCode);
    if (!row) steps.push((row = { stepCode: q.stepCode, correct: 0, total: 0 }));
    row.total += 1;
    if (same(answers[q.id] ?? "", q.correctAnswer)) row.correct += 1;
  }
  const score = steps.reduce((s, r) => s + r.correct, 0);
  const total = paper.questions.length;
  const share = total === 0 ? 0 : score / total;
  return {
    score, total,
    percent: Math.round(share * 100),
    steps,
    gaps: steps.filter((s) => s.correct === 0).map((s) => s.stepCode),
    secure: steps.filter((s) => s.correct === s.total).map((s) => s.stepCode),
    recommendation: total === 0 || share < START_BELOW ? "START_BELOW" : share >= TRY_ABOVE ? "TRY_ABOVE" : "START_HERE",
  };
}
