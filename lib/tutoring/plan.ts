// @featuretrace:tutoring-plan — Rules for a student's session plan: blocks, tutor-led staggering, status transitions.
// Layer: domain
// Data flow: sessions/manage + plan-items routes → plan rules → SessionPlanItem (global)
// Related: lib/tutoring/session-plan.ts
//          app/api/academic/plan-items/[id]/route.ts
// Tests: tests/api/tutoring-plan.test.ts
import type { PlanItemKind, PlanItemStatus } from "@prisma/client";

/** Longest one-to-one teaching block per student per lesson. */
export const MAX_TUTOR_MINUTES = 20;
/** Below this the tutor cannot meaningfully teach each student individually. */
export const MIN_TUTOR_MINUTES = 5;

export type PlanWarning = "TUTOR_TIME_SHORT";
export const PLAN_WARNING_TEXT: Record<PlanWarning, string> = {
  TUTOR_TIME_SHORT: `Each student gets under ${MIN_TUTOR_MINUTES} minutes with the tutor at this group size.`,
};

export interface PlanLesson {
  id: string;
  title: string;
  exerciseIds: string[];
}

export interface PlanItemDraft {
  order: number;
  kind: PlanItemKind;
  title: string;
  startMinute: number;
  plannedMinutes: number;
  exerciseId: string | null;
  ageLessonId: string | null;
}

/** R2-13: whole five-minute blocks; under five is kept as is (the plan warns), so tutor blocks never overlap. */
export function tutorSlotMinutes(lessonMinutes: number, groupSize: number): number {
  const slot = Math.min(MAX_TUTOR_MINUTES, Math.floor(lessonMinutes / Math.max(1, groupSize)));
  return slot < MIN_TUTOR_MINUTES ? slot : slot - (slot % 5);
}

export function planWarnings(lessonMinutes: number, groupSize: number): PlanWarning[] {
  return tutorSlotMinutes(lessonMinutes, groupSize) < MIN_TUTOR_MINUTES ? ["TUTOR_TIME_SHORT"] : [];
}

/**
 * Student `index` gets the tutor at minute index × slot, so tutor-led blocks never overlap. Independent
 * work fills the rest: computer practice before, written work after (split in two when one side is empty).
 */
export function buildStudentPlan(args: {
  index: number;
  groupSize: number;
  lessonMinutes: number;
  lesson: PlanLesson | null;
}): PlanItemDraft[] {
  const { index, groupSize, lessonMinutes, lesson } = args;
  const slot = tutorSlotMinutes(lessonMinutes, groupSize);
  const before = index * slot;
  const after = lessonMinutes - before - slot;
  const name = lesson?.title;
  const content = { ageLessonId: lesson?.id ?? null };
  const computer = (minutes: number): Omit<PlanItemDraft, "order" | "startMinute"> => ({
    kind: "COMPUTER",
    title: name ? `${name}: computer practice` : "Computer practice",
    plannedMinutes: minutes,
    exerciseId: lesson?.exerciseIds[0] ?? null,
    ...content,
  });
  const written = (minutes: number): Omit<PlanItemDraft, "order" | "startMinute"> => ({
    kind: "WRITTEN",
    title: name ? `${name}: written work` : "Written work",
    plannedMinutes: minutes,
    exerciseId: null,
    ...content,
  });
  const tutor = {
    kind: "TUTOR_LED" as const,
    title: name ? `${name}: with the tutor` : "Tutor-led teaching",
    plannedMinutes: slot,
    exerciseId: null,
    ...content,
  };
  // The larger half, in whole five minutes (R2-13: no 14 / 7 / 69 plans); the other half takes the rest.
  const half = (m: number): number => Math.min(m, Math.ceil(m / 10) * 5);

  const blocks =
    before === 0
      ? [tutor, computer(half(after)), written(after - half(after))]
      : after === 0
        ? [computer(half(before)), written(before - half(before)), tutor]
        : [computer(before), tutor, written(after)];

  let start = 0;
  return blocks
    .filter((b) => b.plannedMinutes > 0)
    .map((b, n) => {
      const item = { ...b, order: n + 1, startMinute: start };
      start += b.plannedMinutes;
      return item;
    });
}

const TRANSITIONS: Record<PlanItemStatus, readonly PlanItemStatus[]> = {
  TODO: ["IN_PROGRESS", "DONE", "SKIPPED"],
  IN_PROGRESS: ["DONE", "SKIPPED", "TODO"],
  DONE: ["IN_PROGRESS"],
  SKIPPED: ["TODO"],
};

export function canTransition(from: PlanItemStatus, to: PlanItemStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/**
 * WF-7: the subject the planner starts a picked student on. "" = the most recent placement (the server's default), kept when it
 * has a lesson ready or nothing does; otherwise the first subject that has one.
 */
export function defaultPlanSubject(placements: { subject: string; lesson?: unknown }[]): string {
  if (placements.length === 0 || placements[0].lesson) return "";
  return placements.find((p) => p.lesson)?.subject ?? "";
}

/**
 * WF-7b: the planner's flag for a picked student whose plan would have no lesson. `picked` "" = the most recent placement.
 * Null when the planned subject has a lesson at the student's level.
 */
export function noLessonWarning(
  placements: { subject: string; level: string; lesson?: unknown }[],
  picked: string,
  subjectName: (subject: string) => string,
): string | null {
  if (placements.length === 0) return "Not placed in a subject yet: the plan will be general practice with no lesson or exercise.";
  const p = picked ? placements.find((x) => x.subject === picked) : placements[0];
  // Same as the form's placementOf: a subject the student isn't placed in plans no lesson (never falls back to another subject).
  if (!p) return `Not placed in ${subjectName(picked)}: the plan will have no lesson or exercise. Pick another subject above.`;
  if (p.lesson) return null;
  const next = placements.some((x) => x.lesson) ? "Pick another subject above or add content." : "Add content for this level.";
  return `No ${subjectName(p.subject)} lessons at ${p.level}: the plan will have no lesson or exercise. ${next}`;
}

/** WF-7: written work the student marked finished with no photo of it: the tutor sees "Says finished". */
export function saysFinished(item: { kind: PlanItemKind; status: PlanItemStatus }, evidence: { hasPhoto: boolean; byStudent: boolean }): boolean {
  return item.kind === "WRITTEN" && item.status === "DONE" && evidence.byStudent && !evidence.hasPhoto;
}
