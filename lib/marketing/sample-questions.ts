// @featuretrace:marketing-site — WEB-5: Try a question — one Quick Check item from each year's first step without a reading passage.
// Layer: domain
// Data flow: ALL_STEPS → stepExercise → publicQuestions → SAMPLE_QUESTIONS (home page); answer → checkSample → checkOneAnswer (global)
// Related: components/marketing/TryAQuestion.tsx, components/marketing/actions.ts, lib/exercises.ts
// Tests: tests/api/sample-questions.test.ts
// Quick Check items are practice students already see; Starting Point Checks and Level Tests are never used here.
import { ALL_STEPS, isSkillSubject } from "@/lib/curriculum";
import { stepExercise, stepsFor, type StepDef } from "@/lib/curriculum/skill-map";
import { YEAR_LEVELS, yearLabel, type SkillSubject } from "@/lib/curriculum/terms";
import { checkOneAnswer, publicQuestions } from "@/lib/exercises";

export interface SampleQuestion {
  subject: SkillSubject;
  year: number;
  label: string;
  stepTitle: string;
  question: string;
  options?: string[];
}

function sampleStep(subject: SkillSubject, year: number): StepDef | undefined {
  return stepsFor(ALL_STEPS, subject, year).find((s) => !s.passage);
}

/** The first item whose right option is not listed first (a demo where every answer is "the first one" teaches nothing). */
function sampleIndex(step: StepDef): number {
  const i = step.items(0).findIndex((item) => !item.options || item.answer !== 0);
  return Math.max(i, 0);
}

export const SAMPLE_QUESTIONS: SampleQuestion[] = (["MATHEMATICS", "ENGLISH"] as const).flatMap((subject) =>
  YEAR_LEVELS.flatMap((year) => {
    const step = sampleStep(subject, year);
    if (!step) return [];
    const q = publicQuestions(stepExercise(step).questions)[sampleIndex(step)];
    return [{ subject, year, label: yearLabel(year), stepTitle: step.title, question: q.question, ...(q.options ? { options: q.options } : {}) }];
  }),
);

/** Right → the worked explanation; wrong → the hint. Null for an unknown subject or year, or a blank answer. */
export function checkSample(subject: string, year: number, answer: string): { correct: boolean; message: string } | null {
  if (!isSkillSubject(subject) || !answer.trim()) return null;
  const step = sampleStep(subject, year);
  if (!step) return null;
  const exercise = stepExercise(step);
  const isChoice = exercise.exerciseType === "MULTIPLE_CHOICE";
  const index = sampleIndex(step);
  const check = checkOneAnswer(exercise, index, isChoice ? { selectedOption: answer } : { answer });
  if (!check.gradable) return null;
  return check.correct ? { correct: true, message: check.explanation ?? "That's right." } : { correct: false, message: exercise.questions[index].hint };
}
