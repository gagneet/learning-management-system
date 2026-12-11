// @featuretrace:lesson-plans — One LessonPlan shape for every level lesson: validated, stored in AgeAssessmentLesson.contentData.lessonPlan; platform plans live in code.
// Layer: domain
// Data flow: lib/curriculum/plans (platform, global) or contentData.lessonPlan (centre copy, centre-scoped) → parseLessonPlan / lessonPlanOf → seed, tutor plan view, student lesson (studentView)
// Related: lib/curriculum/plans/index.ts
//          prisma/seed-curriculum.ts
//          lib/academic/curriculum.ts
// Tests: tests/api/lesson-plan.test.ts
import type { Prisma } from "@prisma/client";
import { BAND_LESSON_MINUTES, BAND_STEPS, bandStepCode } from "./bands";
import { ALL_STEPS } from "./index";
import { PLATFORM_PLANS } from "./plans";
import { codeOf } from "./skill-map";

/** One thing to try, with its answer for the tutor (the answer never reaches a student: see studentView). */
export interface PracticeItem {
  prompt: string;
  answer: string;
}

/** A part of the lesson: what the tutor does, in order, and the items the students try. */
export interface Activity {
  title: string;
  steps: string[];
  items?: PracticeItem[];
}

export interface WorkedExample {
  problem: string;
  /** The thinking, one short line per step. */
  steps: string[];
  answer: string;
}

/**
 * A lesson plan, version 1. The exit check is the step's Quick Check (the lesson's own exercise), taken by
 * reference and never copied here; `minutes.check` is its time.
 */
export interface LessonPlan {
  version: 1;
  /** In the student's words: "I can …". */
  objective: string;
  /** 1–5 "I can" or "I know" lines the student can check themselves against. */
  successCriteria: string[];
  vocabulary: { word: string; meaning: string }[];
  warmUp: Activity;
  /** "I do": the explanation and worked examples. */
  teach: { explain: string; workedExamples: WorkedExample[] };
  /** "We do". */
  guided: Activity;
  /** "You do". */
  independent: Activity;
  fastFinisher?: Activity;
  /** Tutor only: what to do for a student who is stuck. */
  support?: string;
  resources: string[];
  /** Step code whose reading passage this lesson reads (for example the year's passage, EN-COMP-1A). */
  passageStep?: string;
  minutes: { warmUp: number; teach: number; guided: number; independent: number; check: number };
}

/** Minutes a step's lesson is planned for: shorter for the youngest. */
export const lessonMinutes = (year: number): number => (year <= 2 ? 30 : 45);

export const PLAN_LIMITS = {
  short: 200,
  title: 80,
  word: 40,
  step: 300,
  explain: 1200,
  support: 600,
  successCriteria: [1, 5],
  vocabulary: 10,
  steps: [1, 8],
  items: 12,
  workedExamples: [1, 4],
  resources: 12,
} as const;

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const PASSAGE_STEPS = new Set(ALL_STEPS.filter((s) => s.passage).map(codeOf));
const MINUTE_KEYS = ["warmUp", "teach", "guided", "independent", "check"] as const;

/** Checks every field; collects all problems so an editor can show them together. */
export function parseLessonPlan(json: unknown, estimatedMinutes?: number): { ok: true; plan: LessonPlan } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const text = (v: unknown, path: string, max: number): void => {
    if (typeof v !== "string" || v.trim() === "") errors.push(`${path} is required`);
    else if (v.length > max) errors.push(`${path} is longer than ${max} characters`);
  };
  const list = (v: unknown, path: string, min: number, max: number, each: (x: unknown, p: string) => void): void => {
    if (!Array.isArray(v) || v.length < min || v.length > max) errors.push(`${path} needs ${min} to ${max} entries`);
    else v.forEach((x, i) => each(x, `${path}[${i}]`));
  };
  const obj = (v: unknown, path: string, check: (o: Json) => void): void => {
    if (!isObject(v)) errors.push(`${path} is required`);
    else check(v);
  };
  const item = (v: unknown, p: string) => obj(v, p, (o) => (text(o.prompt, `${p}.prompt`, PLAN_LIMITS.step), text(o.answer, `${p}.answer`, PLAN_LIMITS.short)));
  const activity = (v: unknown, path: string) =>
    obj(v, path, (a) => {
      text(a.title, `${path}.title`, PLAN_LIMITS.title);
      list(a.steps, `${path}.steps`, PLAN_LIMITS.steps[0], PLAN_LIMITS.steps[1], (x, p) => text(x, p, PLAN_LIMITS.step));
      if (a.items !== undefined) list(a.items, `${path}.items`, 1, PLAN_LIMITS.items, item);
    });

  if (!isObject(json)) return { ok: false, errors: ["A lesson plan must be an object"] };
  const p = json;
  if (p.version !== 1) errors.push("version must be 1");
  text(p.objective, "objective", PLAN_LIMITS.short);
  list(p.successCriteria, "successCriteria", PLAN_LIMITS.successCriteria[0], PLAN_LIMITS.successCriteria[1], (x, q) => text(x, q, PLAN_LIMITS.short));
  list(p.vocabulary, "vocabulary", 0, PLAN_LIMITS.vocabulary, (x, q) =>
    obj(x, q, (o) => (text(o.word, `${q}.word`, PLAN_LIMITS.word), text(o.meaning, `${q}.meaning`, PLAN_LIMITS.short))),
  );
  activity(p.warmUp, "warmUp");
  obj(p.teach, "teach", (t) => {
    text(t.explain, "teach.explain", PLAN_LIMITS.explain);
    list(t.workedExamples, "teach.workedExamples", PLAN_LIMITS.workedExamples[0], PLAN_LIMITS.workedExamples[1], (x, q) =>
      obj(x, q, (w) => {
        text(w.problem, `${q}.problem`, PLAN_LIMITS.step);
        list(w.steps, `${q}.steps`, 1, 6, (s, r) => text(s, r, PLAN_LIMITS.step));
        text(w.answer, `${q}.answer`, PLAN_LIMITS.short);
      }),
    );
  });
  activity(p.guided, "guided");
  activity(p.independent, "independent");
  if (p.fastFinisher !== undefined) activity(p.fastFinisher, "fastFinisher");
  if (p.support !== undefined) text(p.support, "support", PLAN_LIMITS.support);
  list(p.resources, "resources", 0, PLAN_LIMITS.resources, (x, q) => text(x, q, PLAN_LIMITS.short));
  if (p.passageStep !== undefined && (typeof p.passageStep !== "string" || !PASSAGE_STEPS.has(p.passageStep)))
    errors.push("passageStep must be the code of a step with a reading passage");
  obj(p.minutes, "minutes", (m) => {
    for (const k of MINUTE_KEYS) if (!Number.isInteger(m[k]) || (m[k] as number) < 0) errors.push(`minutes.${k} must be a whole number, 0 or more`);
    const total = MINUTE_KEYS.reduce((sum, k) => sum + (Number.isInteger(m[k]) ? (m[k] as number) : 0), 0);
    if (total === 0) errors.push("minutes must add up to more than 0");
    if (estimatedMinutes !== undefined && total > estimatedMinutes) errors.push(`minutes add up to ${total}, more than the lesson's ${estimatedMinutes}`);
  });
  return errors.length ? { ok: false, errors } : { ok: true, plan: p as unknown as LessonPlan };
}

type StudentActivity = Omit<Activity, "items"> & { items?: Omit<PracticeItem, "answer">[] };
export type StudentLessonPlan = Omit<LessonPlan, "support" | "teach" | "warmUp" | "guided" | "independent" | "fastFinisher"> & {
  teach: { explain: string; workedExamples: (Omit<WorkedExample, "answer"> & { answer?: string })[] };
  warmUp: StudentActivity;
  guided: StudentActivity;
  independent: StudentActivity;
  fastFinisher?: StudentActivity;
};

/** The plan for a student: no support note, no practice answers, worked-example answers only once revealed. */
export function studentView(plan: LessonPlan, revealed = false): StudentLessonPlan {
  const act = (a: Activity): StudentActivity => ({ ...a, items: a.items?.map(({ prompt }) => ({ prompt })) });
  const { support: _support, fastFinisher, ...rest } = plan;
  return {
    ...rest,
    warmUp: act(plan.warmUp),
    guided: act(plan.guided),
    independent: act(plan.independent),
    ...(fastFinisher ? { fastFinisher: act(fastFinisher) } : {}),
    teach: { explain: plan.teach.explain, workedExamples: plan.teach.workedExamples.map(({ answer, ...w }) => (revealed ? { ...w, answer } : w)) },
  };
}

/** The reading passage the plan names, or null. */
export function passageOf(plan: LessonPlan): string | null {
  return plan.passageStep ? (ALL_STEPS.find((s) => codeOf(s) === plan.passageStep)?.passage ?? null) : null;
}

/**
 * The row without its lesson plan (2.8.1, audit C-H1): the plan holds the practice answers and the tutor's support note,
 * so general lesson reads never send it. Staff read plans from /api/v1/lesson-plans/[lessonId]; students get studentView().
 * Other contentData keys (videos, worksheets) are kept; the row is not changed.
 */
export function withoutPlan<T extends { contentData?: unknown }>(row: T): T {
  if (!isObject(row.contentData) || !("lessonPlan" in row.contentData)) return row;
  const { lessonPlan: _plan, ...rest } = row.contentData as Record<string, unknown>;
  void _plan;
  return { ...row, contentData: rest };
}

/** contentData with the plan set; any other keys (videos, worksheets) are kept. */
export function withPlan(contentData: Prisma.JsonValue | null | undefined, plan: LessonPlan): Prisma.InputJsonObject {
  return { ...(isObject(contentData) ? (contentData as Prisma.InputJsonObject) : {}), lessonPlan: plan as unknown as Prisma.InputJsonObject };
}

export interface PlanRow {
  centreId: string | null;
  estimatedMinutes: number;
  contentData: Prisma.JsonValue | null;
  skillStep?: { code: string; isActive: boolean } | null;
}

/**
 * The plan of an effective lesson row (pass the row resolveLessons chose, so a centre copy wins). A platform row
 * reads its step's plan from code first, so new platform content is live without a re-seed; a centre copy reads
 * only its own stored plan. A switched-off step, or a stored plan that does not parse, gives null.
 */
export function lessonPlanOf(row: PlanRow, platform: Readonly<Record<string, LessonPlan>> = PLATFORM_PLANS): LessonPlan | null {
  if (row.skillStep && !row.skillStep.isActive) return null;
  if (row.centreId === null && row.skillStep && platform[row.skillStep.code]) return platform[row.skillStep.code];
  const stored = isObject(row.contentData) ? row.contentData.lessonPlan : undefined;
  if (stored === undefined) return null;
  const r = parseLessonPlan(stored, row.estimatedMinutes);
  return r.ok ? r.plan : null;
}

/** Every problem with a set of platform plans: unknown step codes, and plans that don't parse within their lesson's minutes. */
export function platformPlanErrors(plans: Readonly<Record<string, LessonPlan>>): string[] {
  // Step code → the minutes of its lesson: a year step's lesson time, or a band lesson's (Science, Reading, Writing, STEM).
  const minutes = new Map([...ALL_STEPS.map((s) => [codeOf(s), lessonMinutes(s.year)] as const), ...BAND_STEPS.map((s) => [bandStepCode(s), BAND_LESSON_MINUTES] as const)]);
  return Object.entries(plans).flatMap(([code, plan]) => {
    const max = minutes.get(code);
    if (max === undefined) return [`${code} is not a Skill Map step`];
    const r = parseLessonPlan(plan, max);
    return r.ok ? [] : r.errors.map((e) => `${code}: ${e}`);
  });
}
