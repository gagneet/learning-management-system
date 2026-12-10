// @featuretrace:lesson-plans — Loads the lesson a centre uses in place of platform lessons (its own copy wins) with its plan.
// Layer: service
// Data flow: AgeAssessmentLesson (visibleCurriculum(centre) → resolveLessons) → lessonPlanOf → GET /api/v1/lesson-plans/[lessonId], tutor Skill Map (centre-scoped)
// Related: lib/curriculum/lesson-plan.ts
//          lib/academic/curriculum.ts
//          app/api/v1/lesson-plans/[lessonId]/route.ts
//          app/dashboard/tutor/skill-map/page.tsx
// Tests: tests/api/lesson-plan-view.test.ts
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { resolveLessons, visibleCurriculum } from "@/lib/academic/curriculum";
import { lessonPlanOf, type LessonPlan } from "./lesson-plan";

export const PLAN_LESSON_SELECT = {
  id: true,
  title: true,
  assessmentAgeId: true,
  subject: true,
  lessonNumber: true,
  centreId: true,
  estimatedMinutes: true,
  contentData: true,
  skillStep: { select: { code: true, isActive: true } },
} satisfies Prisma.AgeAssessmentLessonSelect;

export type PlanLesson = Prisma.AgeAssessmentLessonGetPayload<{ select: typeof PLAN_LESSON_SELECT }>;

export interface EffectivePlan {
  /** The platform lesson asked about. */
  platformId: string;
  /** The lesson the centre uses: its own active copy, else the platform lesson. */
  lesson: PlanLesson;
  /** Step code of the platform lesson (a centre copy may not name one). */
  stepCode: string | null;
  plan: LessonPlan | null;
}

const keyOf = (r: Pick<PlanLesson, "assessmentAgeId" | "subject" | "lessonNumber">) => ({
  assessmentAgeId: r.assessmentAgeId,
  subject: r.subject,
  lessonNumber: r.lessonNumber,
});

/** For each platform lesson, the lesson the centre uses in its place and that lesson's plan. */
export async function effectivePlanLessons(platform: PlanLesson[], centreId: string | null): Promise<EffectivePlan[]> {
  if (platform.length === 0) return [];
  const visible = await prisma.ageAssessmentLesson.findMany({
    where: { isActive: true, AND: [visibleCurriculum(centreId), { OR: platform.map(keyOf) }] },
    select: PLAN_LESSON_SELECT,
  });
  const winners = resolveLessons(visible);
  const same = (a: PlanLesson, b: PlanLesson) => a.assessmentAgeId === b.assessmentAgeId && a.subject === b.subject && a.lessonNumber === b.lessonNumber;
  return platform.map((p) => {
    const lesson = winners.find((w) => same(w, p)) ?? p;
    return { platformId: p.id, lesson, stepCode: p.skillStep?.code ?? null, plan: lessonPlanOf(lesson) };
  });
}
