// @featuretrace:assessor-queue — Rubrics: four criteria scored 0–4 per subject, and validation of a rubric mark.
// Layer: domain
// Related: lib/marking/queue.ts
//          app/api/v1/marking-queue/marks/route.ts
// Tests: tests/api/marking-queue.test.ts
// Fixed rubrics per subject, shown read-only at /dashboard/assessor/rubrics. An editor needs a stored (centre) rubric model.

export interface Criterion {
  name: string;
  /** Short hint under the name ("clear stance"). */
  hint: string;
}

export const RUBRIC_MAX = 4;

const RUBRICS: Record<string, Criterion[]> = {
  WRITING: [
    { name: "Position & purpose", hint: "clear stance" },
    { name: "Reasons & evidence", hint: "support" },
    { name: "Structure", hint: "paragraphs" },
    { name: "Language & conventions", hint: "spelling, grammar" },
  ],
  READING: [
    { name: "Literal understanding", hint: "finds the facts" },
    { name: "Inference", hint: "reads between the lines" },
    { name: "Vocabulary", hint: "word meaning in context" },
    { name: "Response", hint: "explains with evidence" },
  ],
  MATHEMATICS: [
    { name: "Accuracy", hint: "correct answers" },
    { name: "Method", hint: "working shown" },
    { name: "Reasoning", hint: "explains why" },
    { name: "Communication", hint: "units, notation" },
  ],
  GENERAL: [
    { name: "Understanding", hint: "of the task" },
    { name: "Accuracy", hint: "correct and complete" },
    { name: "Method", hint: "working or process" },
    { name: "Communication", hint: "clear and organised" },
  ],
};

/** The built-in library, for the read-only Rubrics page: each rubric and example subjects that use it. */
export const RUBRIC_LIBRARY: { name: string; subjects: string[]; criteria: Criterion[] }[] = [
  { name: "Writing", subjects: ["WRITING", "ENGLISH", "SPELLING"], criteria: RUBRICS.WRITING },
  { name: "Reading", subjects: ["READING"], criteria: RUBRICS.READING },
  { name: "Mathematics", subjects: ["MATHEMATICS", "NUMERACY"], criteria: RUBRICS.MATHEMATICS },
  { name: "General", subjects: ["SCIENCE", "STEM"], criteria: RUBRICS.GENERAL },
];

/** Subject (enum or label, any case) → its rubric. English and spelling use Writing; numeracy uses Mathematics. */
export function rubricFor(subject: string | null | undefined): Criterion[] {
  const s = (subject ?? "").toUpperCase();
  if (/WRIT|ENGLISH|SPELL/.test(s)) return RUBRICS.WRITING;
  if (/READ/.test(s)) return RUBRICS.READING;
  if (/MATH|NUMERA/.test(s)) return RUBRICS.MATHEMATICS;
  return RUBRICS.GENERAL;
}

export type RubricMarkResult =
  | { ok: true; value: { scores: (number | null)[]; total: number; max: number; feedback: string } }
  | { ok: false; error: string };

/**
 * One score per criterion, each an integer 0–4 (null = not scored yet, allowed in a draft).
 * Releasing needs every criterion scored and written feedback (parents see it).
 */
export function validateRubricMark(input: { scores: unknown; feedback: unknown; criteria: string[]; release: boolean }): RubricMarkResult {
  const { scores, criteria, release } = input;
  if (!Array.isArray(scores) || scores.length !== criteria.length) return { ok: false, error: `Score each of the ${criteria.length} criteria.` };
  for (const v of scores) {
    if (v === null && !release) continue;
    if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > RUBRIC_MAX) return { ok: false, error: `Scores are whole numbers from 0 to ${RUBRIC_MAX}.` };
  }
  const feedback = typeof input.feedback === "string" ? input.feedback.trim() : "";
  if (release && !feedback) return { ok: false, error: "Describe the work and the next step before releasing." };
  if (feedback.length > 4000) return { ok: false, error: "Feedback is too long." };
  const clean = scores as (number | null)[];
  return { ok: true, value: { scores: clean, total: clean.reduce<number>((a, b) => a + (b ?? 0), 0), max: criteria.length * RUBRIC_MAX, feedback } };
}
