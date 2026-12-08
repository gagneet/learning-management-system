// @featuretrace:promotion-readiness — R2-1: the one rule for "ready for the level test": every lesson the level has (for that
//                                     subject and centre), each mastered at or above the student's pass mark (WF-3g).
// Layer: domain
// Data flow: lib/academic/promotion-readiness-db.ts (lessons + completions, centre-scoped) → isMastered / levelProgress
//            → refreshLessonProgress (stored flag) and every progress card (student, parent, tutor)
// Related: lib/academic/promotion-readiness-db.ts
//          lib/academic/lesson-progress.ts
//          lib/tutoring/mastery-rules.ts
// Tests: tests/api/promotion-readiness.test.ts
// Pure (no prisma): imported by client components.

export interface CompletionForMastery {
  status: string;
  percentageScore: number | null;
  score: number | null;
  maxScore: number | null;
}

/** Statuses that mean a verdict was given (an assessor's mark, or the tutor's Advance in the wrap-up). */
const DONE = new Set(["MARKED", "COMPLETED"]);

/**
 * Mastered: a verdict at or above the pass mark. A completion with no score is the tutor's Advance (COMPLETED) or a mark
 * given without a score; the tutor or marker judged it against the pass mark, so it counts.
 */
export function isMastered(c: CompletionForMastery, passMark: number): boolean {
  if (!DONE.has(c.status)) return false;
  const pct = c.percentageScore ?? (c.score !== null && c.maxScore !== null && c.maxScore > 0 ? (c.score / c.maxScore) * 100 : null);
  return pct === null || pct >= passMark;
}

export type LessonVerdict = "mastered" | "again" | "waiting";
export const VERDICT_LABEL: Record<LessonVerdict, string> = { mastered: "Mastered", again: "Needs another go", waiting: "Waiting for marking" };

/** One lesson as student, parent and tutor all see it: mastered, needs another go (below the pass mark or sent back), waiting, or null (not handed in). */
export function lessonVerdict(c: CompletionForMastery, passMark: number): LessonVerdict | null {
  if (c.status === "SUBMITTED") return "waiting";
  if (c.status === "NEEDS_REVISION") return "again";
  if (!DONE.has(c.status)) return null;
  return isMastered(c, passMark) ? "mastered" : "again";
}

/** Distinct lesson numbers mastered among the level's own lessons (a centre lesson and the platform one it replaced are one step). */
export function masteredLessonNumbers(
  rows: (CompletionForMastery & { lessonNumber: number })[],
  passMark: number,
  levelLessons: ReadonlySet<number>,
): Set<number> {
  return new Set(rows.filter((r) => levelLessons.has(r.lessonNumber) && isMastered(r, passMark)).map((r) => r.lessonNumber));
}

export interface LevelProgress {
  mastered: number;
  required: number;
  left: number;
  ready: boolean;
}

/**
 * `required` = lessons the level has. Ready when every one is mastered; a placement already flagged ready (`flagged`) stays
 * ready if a lesson is added to the level later. A level with no lessons is never ready.
 */
export function levelProgress(mastered: number, required: number, flagged = false): LevelProgress {
  const m = Math.max(0, Math.min(mastered, required));
  const ready = flagged || (required > 0 && m >= required);
  return { mastered: m, required, left: ready ? 0 : required - m, ready };
}

/** The line under a subject card. */
export function nextStepText(p: LevelProgress): string {
  if (p.ready) return "Ready for the next level test";
  if (p.required === 0) return "No lessons at this level yet";
  return `${p.left} lesson${p.left === 1 ? "" : "s"} to the next level test`;
}

/** Assessment Levels and the supervisor overview: why a level+subject cannot be completed, or null when it can. */
export function curriculumGap(lessons: number, hasTest: boolean): string | null {
  if (lessons === 0) return "No lessons";
  if (!hasTest) return "No test for this level";
  return null;
}
