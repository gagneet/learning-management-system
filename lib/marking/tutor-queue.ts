// @featuretrace:tutor-marking — Pure logic for the tutor's marking queue: kinds, URL filter, oldest first, auto scores, the optional rubric.
// Layer: domain
// Data flow: lib/marking/tutor-load.ts (DB → TutorMarkRow) → these helpers → TutorMarkingQueue (list, preview, mark panel)
// Related: lib/marking/tutor-load.ts
//          lib/marking/rubrics.ts
//          app/dashboard/tutor/marking/TutorMarkingQueue.tsx
// Tests: tests/api/tutor-marking-queue.test.ts
import type { AttemptWork } from "@/components/exercises/AttemptReview";
import { RUBRIC_MAX } from "./rubrics";

export type TutorMarkKind = "lesson" | "paper" | "homework";
export const TUTOR_MARK_KINDS: TutorMarkKind[] = ["lesson", "paper", "homework"];
export const KIND_LABEL: Record<TutorMarkKind, string> = { lesson: "Lesson", paper: "Paper", homework: "Homework" };

/** One markable item, serialisable for the client. */
export interface TutorMarkRow {
  kind: TutorMarkKind;
  id: string;
  studentId: string;
  studentName: string;
  /** "#4 · Adding fractions", the exercise, or the plan item. */
  title: string;
  /** "Mathematics · Level 9.3", "Due 4 Dec". */
  meta: string;
  subject: string | null;
  /** WF-11: the lesson's strand (rubric choice), when it has one. */
  strand: string | null;
  /** WF-11: someone else's draft holds this item ("Being marked by …"); null or absent = free. */
  heldBy?: string | null;
  /** ISO; null when the source never recorded a hand-in time. */
  submittedAt: string | null;
  /** What the student answered (lessons and homework). */
  work: AttemptWork[];
  lesson?: { placementId: string; lessonId: string; description: string | null; objectives: string[]; timeSpentMinutes: number | null };
  paper?: { mimeType: string; score: number | null; maxScore: number | null; feedback: string | null };
  homework?: { maxScore: number; score: number | null; feedback: string | null; status: string; dueDate: string | null; courseTitle: string | null };
}

export const rowKey = (r: Pick<TutorMarkRow, "kind" | "id">) => `${r.kind}:${r.id}`;

/** `?type=` → a kind, or null for All (junk included). */
export function parseMarkFilter(v: string | string[] | undefined): TutorMarkKind | null {
  const s = Array.isArray(v) ? v[0] : v;
  return TUTOR_MARK_KINDS.find((k) => k === s) ?? null;
}

/** Longest wait first; items without a hand-in time last. */
export function sortTutorQueue<T extends { submittedAt: string | null }>(rows: T[]): T[] {
  const t = (r: T) => (r.submittedAt ? new Date(r.submittedAt).getTime() : Infinity);
  return [...rows].sort((a, b) => t(a) - t(b));
}

export function kindCounts(rows: { kind: TutorMarkKind }[]): Record<"all" | TutorMarkKind, number> {
  const out = { all: rows.length, lesson: 0, paper: 0, homework: 0 };
  for (const r of rows) out[r.kind] += 1;
  return out;
}

/** The auto-marked total over the attempts that have a score; null when nothing was auto-scored. */
export function autoScoreOf(work: { score: number | null; maxScore: number }[]): { score: number; max: number } | null {
  const scored = work.filter((w) => w.score !== null);
  if (scored.length === 0) return null;
  return { score: scored.reduce((a, w) => a + (w.score ?? 0), 0), max: scored.reduce((a, w) => a + w.maxScore, 0) };
}

const half = (v: number) => Math.round(v * 2) / 2;

/** A complete rubric (0–4 per criterion) as a score out of `outOf`, to the nearest half mark; null until every criterion is scored. */
export function rubricToScore(scores: (number | null)[], outOf: number): number | null {
  if (scores.length === 0 || scores.some((s) => s === null)) return null;
  const total = scores.reduce<number>((a, b) => a + (b ?? 0), 0);
  return half((total / (scores.length * RUBRIC_MAX)) * outOf);
}

/** The auto mark scaled to `outOf` (100 for a lesson's percentage), to the nearest half; null without one. */
export function suggestedScore(auto: { score: number; max: number } | null, outOf: number): number | null {
  if (!auto || !(auto.max > 0)) return null;
  return half((auto.score / auto.max) * outOf);
}
