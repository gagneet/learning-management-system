// @featuretrace:lesson-plans — LP-5 rules for a centre's own lesson: where a copy came from, whether the platform plan changed since, and the editor's input.
// Layer: domain
// Data flow: AgeAssessmentLesson.contentData (copiedFrom, lessonPlan) + editor body → parseCentreLessonInput / rewordQuestions / platformChanged (centre-scoped)
// Related: lib/curriculum/centre-lessons-db.ts
//          lib/curriculum/lesson-plan.ts
//          app/api/v1/lessons/[lessonId]/plan/route.ts
// Tests: tests/api/centre-lessons.test.ts
import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { parseLessonPlan, type LessonPlan } from "./lesson-plan";

export const TITLE_MAX = 120;
export const QUESTION_MAX = 300;

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/** Where a centre's copy came from: the platform lesson and the plan it held then. */
export interface CopiedFrom {
  lessonId: string;
  planHash: string | null;
  copiedAt: string;
}

/** JSON with object keys sorted, so the same plan gives the same text whether it came from code or from jsonb. */
const canonical = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(canonical).join(",")}]`
  : isObject(v) ? `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}`
  : JSON.stringify(v);

/** A short fingerprint of a plan, to tell later whether the platform plan changed. */
export function planHash(plan: LessonPlan | null): string | null {
  return plan ? createHash("sha256").update(canonical(plan)).digest("hex").slice(0, 16) : null;
}

/** The copy's contentData: the platform's other keys, the platform plan (or none) and the copied-from marker. */
export function copyContentData(platformData: Prisma.JsonValue | null | undefined, plan: LessonPlan | null, platformId: string, now: Date): Prisma.InputJsonObject {
  const { lessonPlan: _old, ...rest } = isObject(platformData) ? (platformData as Prisma.InputJsonObject) : {};
  const copiedFrom: CopiedFrom = { lessonId: platformId, planHash: planHash(plan), copiedAt: now.toISOString() };
  const base: Prisma.InputJsonObject = { ...rest, copiedFrom: copiedFrom as unknown as Prisma.InputJsonObject };
  return plan ? { ...base, lessonPlan: plan as unknown as Prisma.InputJsonObject } : base;
}

export function copiedFromOf(contentData: unknown): CopiedFrom | null {
  const c = isObject(contentData) ? contentData.copiedFrom : undefined;
  if (!isObject(c) || typeof c.lessonId !== "string") return null;
  return { lessonId: c.lessonId, planHash: typeof c.planHash === "string" ? c.planHash : null, copiedAt: typeof c.copiedAt === "string" ? c.copiedAt : "" };
}

/** True when the platform plan is no longer the one this copy was made from (a lesson the centre wrote never is). */
export function platformChanged(copyData: unknown, platformPlan: LessonPlan | null): boolean {
  const from = copiedFromOf(copyData);
  return from !== null && from.planHash !== planHash(platformPlan);
}

/** New wording for each Quick Check question; answers, options and hints are kept as they are. */
export function rewordQuestions(questions: Prisma.JsonValue, wording: string[]): { ok: true; questions: Prisma.InputJsonValue[] } | { ok: false; errors: string[] } {
  if (!Array.isArray(questions) || !questions.every(isObject)) return { ok: false, errors: ["This Quick Check cannot be reworded here"] };
  if (wording.length !== questions.length) return { ok: false, errors: [`quickCheck needs ${questions.length} entries, one per question`] };
  const errors: string[] = [];
  wording.forEach((w, i) => {
    if (w.trim() === "") errors.push(`quickCheck[${i}] is required`);
    else if (w.length > QUESTION_MAX) errors.push(`quickCheck[${i}] is longer than ${QUESTION_MAX} characters`);
  });
  if (errors.length) return { ok: false, errors };
  return { ok: true, questions: questions.map((q, i) => ({ ...(q as Prisma.InputJsonObject), question: wording[i].trim() })) };
}

export interface CentreLessonInput {
  title: string;
  plan: LessonPlan;
  /** One new wording per Quick Check question, in order; absent = unchanged. */
  quickCheck?: string[];
}

/** The editor's body, checked on the server: title, the plan (parseLessonPlan within the lesson's minutes), Quick Check wording. */
export function parseCentreLessonInput(body: unknown, estimatedMinutes: number): { ok: true; input: CentreLessonInput } | { ok: false; errors: string[] } {
  if (!isObject(body)) return { ok: false, errors: ["The lesson must be an object"] };
  const errors: string[] = [];
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) errors.push("title is required");
  else if (title.length > TITLE_MAX) errors.push(`title is longer than ${TITLE_MAX} characters`);
  const parsed = parseLessonPlan(body.plan, estimatedMinutes);
  if (!parsed.ok) errors.push(...parsed.errors);
  const qc = body.quickCheck;
  if (qc !== undefined && (!Array.isArray(qc) || !qc.every((x) => typeof x === "string"))) errors.push("quickCheck must be a list of questions");
  if (errors.length || !parsed.ok) return { ok: false, errors };
  return { ok: true, input: { title, plan: parsed.plan, ...(qc !== undefined && { quickCheck: qc as string[] }) } };
}

/** A plan to start from when there is none yet: every required field empty, so the editor lists what to fill in. */
export function blankPlan(minutes: number): LessonPlan {
  const activity = { title: "", steps: [""] };
  const part = Math.floor(minutes / 5);
  return {
    version: 1,
    objective: "",
    successCriteria: [""],
    vocabulary: [],
    warmUp: activity,
    teach: { explain: "", workedExamples: [{ problem: "", steps: [""], answer: "" }] },
    guided: activity,
    independent: activity,
    resources: [],
    minutes: { warmUp: part, teach: part, guided: part, independent: part, check: minutes - 4 * part },
  };
}

/** How each Quick Check question reads now, for the editor; null when the questions are not a list of { question }. */
export function questionWording(questions: Prisma.JsonValue | undefined): string[] | null {
  if (!Array.isArray(questions) || questions.length === 0) return null;
  const out = questions.map((q) => (isObject(q) && typeof q.question === "string" ? q.question : null));
  return out.every((q): q is string => q !== null) ? out : null;
}

/** The number a new lesson takes: the first of 1–25 the level does not use for that subject; null when all are used. */
export function nextLessonNumber(used: Iterable<number>): number | null {
  const taken = new Set(used);
  for (let n = 1; n <= 25; n++) if (!taken.has(n)) return n;
  return null;
}
