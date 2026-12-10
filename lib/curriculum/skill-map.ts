// @featuretrace:skill-map — Shapes and pure helpers for the Skill Map (strand → topic → step) and its questions.
// Layer: domain
// Data flow: maths.ts / english.ts step lists → stepsFor / ladder / stepExercise → seed, papers, tutor Skill Map page (global)
// Related: lib/curriculum/maths.ts
//          lib/curriculum/english.ts
//          lib/curriculum/papers.ts
//          prisma/seed-curriculum.ts
// Tests: tests/api/skill-map.test.ts
import { stepCode, type SkillSubject } from "./terms";

/** One question as authored: the key, a hint for a second try and the worked solution travel with it. */
export interface Item {
  question: string;
  /** Multiple choice when present. */
  options?: string[];
  /** The number, or the index of the right option. */
  answer: number;
  hint: string;
  explanation: string;
}

export interface TopicDef {
  code: string;
  strand: string;
  title: string;
}

export interface StrandDef {
  code: string;
  title: string;
}

export interface StepDef {
  subject: SkillSubject;
  topic: string;
  /** 0 = Foundation, 1–10. */
  year: number;
  letter: string;
  title: string;
  /** What the student can do after this step, in one line. */
  goal: string;
  /** Australian Curriculum v9.0 content description codes this step works towards. */
  codes: string[];
  /** A text the questions refer to (reading steps). */
  passage?: string;
  /** Questions for a variant: 0 = the step's Quick Check, others feed papers. Always the same for the same variant. */
  items: (variant: number) => Item[];
  /**
   * English only (LP-14): questions for practice, kept apart from the Quick Check so practice never gives the check
   * away. The lesson pack's Stretch tier and the Practice Sheet use these. Maths has none: its variants make new numbers.
   */
  practice?: Item[];
}

export const codeOf = (s: StepDef): string => stepCode(s.subject, s.topic, s.year, s.letter);

const norm = (s: string): string => s.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * What makes two questions the same: the wording and the set of options, ignoring case, spacing and option order.
 * English stems repeat ("Which word is spelt correctly?") with different options, and those are different questions.
 */
export function questionKey(question: string, options?: readonly string[]): string {
  return [norm(question), ...(options ?? []).map(norm).sort()].join(" | ");
}

/** Steps of a subject at a school year, in teaching order (their position is the lesson number). */
export function stepsFor<T extends StepDef>(all: readonly T[], subject: SkillSubject, year: number): T[] {
  return all.filter((s) => s.subject === subject && s.year === year);
}

/** A topic's steps from the lowest year up: what comes before and after any step. */
export function ladder<T extends StepDef>(all: readonly T[], subject: SkillSubject, topic: string): T[] {
  return all.filter((s) => s.subject === subject && s.topic === topic).sort((a, b) => a.year - b.year || a.letter.localeCompare(b.letter));
}

/** Small seeded generator (mulberry32): the same seed always gives the same questions. */
export function rng(seed: number): (lo: number, hi: number) => number {
  let a = (seed >>> 0) + 0x9e3779b9;
  return (lo, hi) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const x = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return lo + Math.floor(x * (hi - lo + 1));
  };
}

export type Rand = ReturnType<typeof rng>;

/** A numeric question. */
export function num(question: string, answer: number, hint: string, explanation: string): Item {
  return { question, answer: Math.round(answer * 100) / 100, hint, explanation };
}

/** A multiple-choice question; the right option's position depends on `at` so it isn't always first. */
export function choice(at: number, question: string, correct: string, wrong: string[], hint: string, explanation: string): Item {
  const i = Math.abs(at) % (wrong.length + 1);
  return { question, options: [...wrong.slice(0, i), correct, ...wrong.slice(i)], answer: i, hint, explanation };
}

export interface StepExercise {
  exerciseType: "MULTIPLE_CHOICE" | "NUMERICAL";
  title: string;
  instructions: string;
  questions: { question: string; options?: string[]; hint: string; explanation: string }[];
  expectedAnswers: { questionIndex: number; answer: number }[];
}

/**
 * A step's questions in the stored Exercise shape. `hint` and `explanation` sit on each question and are removed by
 * publicQuestions() before anything reaches a student. A step is all multiple choice or all numeric.
 */
export function stepExercise(step: StepDef, variant = 0): StepExercise {
  const items = step.items(variant);
  const isChoice = items.every((i) => i.options);
  return {
    exerciseType: isChoice ? "MULTIPLE_CHOICE" : "NUMERICAL",
    title: `Quick Check: ${step.title}`,
    instructions: step.passage ? `Read this, then answer the questions.\n\n${step.passage}` : isChoice ? "Choose the best answer for each question." : "Type the number for each answer.",
    questions: items.map(({ question, options, hint, explanation }) => (options ? { question, options, hint, explanation } : { question, hint, explanation })),
    expectedAnswers: items.map((i, questionIndex) => ({ questionIndex, answer: i.answer })),
  };
}
