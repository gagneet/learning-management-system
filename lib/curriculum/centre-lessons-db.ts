// @featuretrace:lesson-plans — LP-5: copy a platform lesson to a centre (with its Quick Check), save the centre's plan, go back to the platform version.
// Layer: service
// Data flow: AgeAssessmentLesson (platform, centreId NULL) → centre copy (centreId from the session) + Exercise copies; upcoming TODO plan items re-pointed (centre-scoped)
// Related: lib/curriculum/centre-lessons.ts
//          lib/academic/curriculum.ts
//          app/api/v1/lessons/[lessonId]/centre-copy/route.ts
//          app/api/v1/lessons/[lessonId]/plan/route.ts
// Tests: tests/api/centre-lessons-routes.test.ts
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canEditCurriculumRow } from "@/lib/academic/curriculum";
import { lessonPlanOf, withPlan } from "./lesson-plan";
import { PLAN_LESSON_SELECT } from "./lesson-plan-db";
import { copyContentData, planHash, rewordQuestions, type CentreLessonInput } from "./centre-lessons";

const EXERCISE_COPY_SELECT = {
  id: true,
  sequenceOrder: true,
  exerciseType: true,
  title: true,
  instructions: true,
  questions: true,
  expectedAnswers: true,
  maxScore: true,
  timeLimit: true,
  isAutoGradable: true,
  difficulty: true,
} satisfies Prisma.ExerciseSelect;

const COPY_SELECT = {
  ...PLAN_LESSON_SELECT,
  description: true,
  learningObjectives: true,
  difficultyScore: true,
  curriculumCode: true,
  strandArea: true,
  exercises: { where: { isActive: true }, orderBy: { sequenceOrder: "asc" }, select: EXERCISE_COPY_SELECT },
} satisfies Prisma.AgeAssessmentLessonSelect;

type LessonExercises = { id: string; exercises: { id: string }[] };

/**
 * Upcoming work (TODO items in this centre's sessions not yet started) that teaches `from` now teaches `to`,
 * at the same place in its exercise list. Work already done keeps its record.
 */
async function repointPlans(tx: Prisma.TransactionClient, centreId: string, from: LessonExercises, to: LessonExercises): Promise<void> {
  const items = await tx.sessionPlanItem.findMany({
    where: { centreId, ageLessonId: from.id, status: "TODO", enrollment: { session: { status: "SCHEDULED" } } },
    select: { id: true, exerciseId: true },
  });
  const fromIds = from.exercises.map((e) => e.id);
  for (const i of items) {
    const at = i.exerciseId ? Math.max(0, fromIds.indexOf(i.exerciseId)) : 0;
    await tx.sessionPlanItem.update({
      where: { id: i.id },
      data: { ageLessonId: to.id, ...(i.exerciseId && { exerciseId: to.exercises[at]?.id ?? to.exercises[0]?.id ?? null }) },
    });
  }
}

export type CopyResult = { status: 404 } | { status: 409; lessonId: string } | { status: 201; lessonId: string; title: string };

/** Copies an active platform lesson, its plan and its Quick Check to the centre. A copy reverted earlier is brought back with fresh content. */
export async function copyLessonToCentre(platformId: string, centreId: string, now = new Date()): Promise<CopyResult> {
  const platform = await prisma.ageAssessmentLesson.findFirst({ where: { id: platformId, centreId: null, isActive: true }, select: COPY_SELECT });
  if (!platform) return { status: 404 };
  const key = { assessmentAgeId: platform.assessmentAgeId, subject: platform.subject, lessonNumber: platform.lessonNumber };
  const existing = await prisma.ageAssessmentLesson.findFirst({ where: { ...key, centreId }, select: { id: true, isActive: true } });
  if (existing?.isActive) return { status: 409, lessonId: existing.id };

  const fields = {
    title: platform.title,
    description: platform.description,
    learningObjectives: platform.learningObjectives ?? undefined,
    difficultyScore: platform.difficultyScore,
    estimatedMinutes: platform.estimatedMinutes,
    curriculumCode: platform.curriculumCode,
    strandArea: platform.strandArea,
    contentData: copyContentData(platform.contentData, lessonPlanOf(platform), platform.id, now),
    isActive: true,
  };
  const copy = await prisma.$transaction(async (tx) => {
    const row = existing
      ? await tx.ageAssessmentLesson.update({ where: { id: existing.id }, data: fields, select: { id: true } })
      : await tx.ageAssessmentLesson.create({ data: { ...fields, ...key, centreId }, select: { id: true } });
    // A copy brought back starts from the platform's Quick Check again: its earlier exercises stay switched off.
    if (existing) await tx.exercise.updateMany({ where: { ageLessonId: row.id }, data: { isActive: false } });
    const exercises: { id: string }[] = [];
    for (const { id: _id, ...e } of platform.exercises) {
      exercises.push(
        await tx.exercise.create({
          data: { ...e, questions: e.questions as Prisma.InputJsonValue, expectedAnswers: (e.expectedAnswers ?? undefined) as Prisma.InputJsonValue | undefined, ageLessonId: row.id },
          select: { id: true },
        }),
      );
    }
    await repointPlans(tx, centreId, platform, { id: row.id, exercises });
    return row;
  });
  return { status: 201, lessonId: copy.id, title: platform.title };
}

const OWN_SELECT = {
  id: true,
  title: true,
  estimatedMinutes: true,
  contentData: true,
  assessmentAgeId: true,
  subject: true,
  lessonNumber: true,
  exercises: { where: { isActive: true }, orderBy: { sequenceOrder: "asc" }, take: 1, select: { id: true, questions: true } },
} satisfies Prisma.AgeAssessmentLessonSelect;

/** The centre's own active lesson (never another centre's, never a platform lesson). */
export function ownLesson(lessonId: string, centreId: string) {
  return prisma.ageAssessmentLesson.findFirst({ where: { id: lessonId, centreId, isActive: true }, select: OWN_SELECT });
}

export type SaveResult =
  | { status: 404 }
  | { status: 400; errors: string[] }
  | { status: 200; before: { title: string; planHash: string | null }; after: { title: string; planHash: string | null; quickCheckReworded: boolean } };

/** Saves an already-parsed plan (and Quick Check wording) on the centre's own lesson. */
export async function saveCentreLesson(lessonId: string, centreId: string, input: CentreLessonInput): Promise<SaveResult> {
  const row = await ownLesson(lessonId, centreId);
  if (!row) return { status: 404 };
  const check = row.exercises[0];
  let questions: Prisma.InputJsonValue[] | null = null;
  if (input.quickCheck) {
    if (!check) return { status: 400, errors: ["This lesson has no Quick Check to reword"] };
    const r = rewordQuestions(check.questions, input.quickCheck);
    if (!r.ok) return { status: 400, errors: r.errors };
    questions = r.questions;
  }
  const before = { title: row.title, planHash: planHash(lessonPlanOf({ ...row, centreId })) };
  await prisma.$transaction(async (tx) => {
    await tx.ageAssessmentLesson.update({ where: { id: row.id }, data: { title: input.title, contentData: withPlan(row.contentData, input.plan) } });
    if (check && questions) await tx.exercise.update({ where: { id: check.id }, data: { questions } });
  });
  return { status: 200, before, after: { title: input.title, planHash: planHash(input.plan), quickCheckReworded: questions !== null } };
}

export type RemoveResult = { status: 404 } | { status: 200; platformId: string | null };

/**
 * Takes the centre's lesson out of use: the platform lesson with the same number is used again (or, for a lesson the
 * centre wrote, the level has one lesson fewer). The row and its exercises are switched off, never deleted, so marked
 * work keeps its record.
 */
export async function removeCentreLesson(lessonId: string, centreId: string): Promise<RemoveResult> {
  const row = await prisma.ageAssessmentLesson.findFirst({
    where: { id: lessonId, centreId, isActive: true },
    select: { id: true, assessmentAgeId: true, subject: true, lessonNumber: true, exercises: { where: { isActive: true }, orderBy: { sequenceOrder: "asc" }, select: { id: true } } },
  });
  if (!row) return { status: 404 };
  const platform = await prisma.ageAssessmentLesson.findFirst({
    where: { assessmentAgeId: row.assessmentAgeId, subject: row.subject, lessonNumber: row.lessonNumber, centreId: null, isActive: true },
    select: { id: true, exercises: { where: { isActive: true }, orderBy: { sequenceOrder: "asc" }, select: { id: true } } },
  });
  await prisma.$transaction(async (tx) => {
    await tx.ageAssessmentLesson.update({ where: { id: row.id }, data: { isActive: false } });
    await tx.exercise.updateMany({ where: { ageLessonId: row.id }, data: { isActive: false } });
    if (platform) await repointPlans(tx, centreId, row, platform);
  });
  return { status: 200, platformId: platform?.id ?? null };
}

/** The centre whose lessons this person may edit: a leader's own centre (ASSESSMENT_LEVEL_MANAGE), never one from a request. */
export function editorCentre(session: { user: { role: string; centerId?: string | null } }): string | null {
  const centreId = session.user.centerId ?? null;
  return centreId && canEditCurriculumRow(session, centreId, "lesson") ? centreId : null;
}
