// @featuretrace:exercise-item-check — Level lesson in the lesson-player frame: the lesson, its practice exercises, its status flow.
// @featuretrace:lesson-plans — LP-3: a lesson with a plan offers "Learn the lesson" (the student's online lesson).
// Layer: frontend
// Data flow: placement (own) → lesson (effective for centre) → its active exercises + own handed-in attempts → LessonDetailClient (centre-scoped)
// Related: components/exercises/player/PlayerHeader.tsx
//          app/dashboard/student/lessons/[lessonId]/page.tsx (LP-3: "Learn the lesson")
//          app/api/v1/student-placements/[id]/lesson-completions/route.ts
// Tests: tests/api/lesson-player.test.ts
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isEffectiveForCentre, resolveLessons, visibleCurriculum } from "@/lib/academic/curriculum";
import { LessonDetailClient } from "./LessonDetailClient";
import PageCrumb from "@/components/navigation/PageCrumb";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { studentTier } from "@/lib/student-band";
import { lessonPlanOf } from "@/lib/curriculum/lesson-plan";

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ placementId: string; lessonId: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");

  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const { placementId, lessonId } = await params;

  // Fetch placement and verify ownership
  const placement = await prisma.studentAgeAssessment.findUnique({
    where: { id: placementId },
    include: {
      currentAge: { select: { id: true, displayLabel: true, australianYear: true } },
    },
  });

  if (!placement || placement.studentId !== user.id) redirect("/dashboard/student/assessment");

  // Fetch the lesson
  const lesson = await prisma.ageAssessmentLesson.findUnique({
    where: { id: lessonId },
    include: { skillStep: { select: { code: true, isActive: true } } },
  });

  if (
    !lesson ||
    lesson.assessmentAgeId !== placement.currentAgeId ||
    !(await isEffectiveForCentre("lesson", lesson, placement.centreId))
  ) {
    redirect(`/dashboard/student/assessment`);
  }

  // Fetch completion record if exists
  const completion = await prisma.ageLessonCompletion.findFirst({
    where: { studentId: user.id, placementId, lessonId },
    include: {
      gradedBy: { select: { name: true, role: true } },
    },
  });

  // Navigation: prev/next lessons
  const allLessons = resolveLessons(
    await prisma.ageAssessmentLesson.findMany({
      where: {
        assessmentAgeId: placement.currentAgeId,
        subject: placement.subject,
        isActive: true,
        ...visibleCurriculum(placement.centreId),
      },
      select: { id: true, assessmentAgeId: true, subject: true, lessonNumber: true, centreId: true, title: true },
      orderBy: { lessonNumber: "asc" },
    })
  );
  // Practice attached to this lesson (an effective lesson's exercises are usable by the centre). Never send questions.
  const exercises = await prisma.exercise.findMany({
    where: { ageLessonId: lesson.id, isActive: true },
    select: { id: true, title: true, questions: true },
    orderBy: [{ sequenceOrder: "asc" }, { createdAt: "asc" }],
  });
  const handedIn = new Set(
    (
      await prisma.exerciseAttempt.findMany({
        where: { studentId: user.id, exerciseId: { in: exercises.map((e) => e.id) }, status: { not: "IN_PROGRESS" } },
        select: { exerciseId: true },
        distinct: ["exerciseId"],
      })
    ).map((a) => a.exerciseId),
  );

  const currentIdx = allLessons.findIndex((l) => l.id === lessonId);
  const prevLesson = currentIdx > 0 ? allLessons[currentIdx - 1] : null;
  const nextLesson = currentIdx < allLessons.length - 1 ? allLessons[currentIdx + 1] : null;

  const timeZone = await centreTimezone(placement.centreId);
  return (
    <>
      <PageCrumb label={lesson.title} />
      <LessonDetailClient
        placementId={placementId}
        timeZone={timeZone}
        // LP-3: the online lesson (Learn → See it → Try one), when the lesson has a plan.
        learnHref={lessonPlanOf(lesson) ? `/dashboard/student/lessons/${lesson.id}` : undefined}
        young={studentTier((await prisma.user.findUnique({ where: { id: user.id }, select: { dateOfBirth: true } }))?.dateOfBirth, new Date(), timeZone) === "tier1"}
        placement={{
          id: placement.id,
          subject: placement.subject,
          lessonsCompleted: placement.lessonsCompleted,
          lessonsRequired: allLessons.length,
          readyForPromotion: placement.readyForPromotion,
          currentAge: placement.currentAge,
        }}
        lesson={{
          id: lesson.id,
          lessonNumber: lesson.lessonNumber,
          title: lesson.title,
          description: lesson.description,
          learningObjectives: lesson.learningObjectives as Array<{
            objective: string;
            bloomsLevel?: string;
          }> | null,
          difficultyScore: lesson.difficultyScore,
          estimatedMinutes: lesson.estimatedMinutes,
          curriculumCode: lesson.curriculumCode,
          strandArea: lesson.strandArea,
          subject: lesson.subject,
        }}
        completion={
          completion
            ? {
                id: completion.id,
                status: completion.status,
                score: completion.score,
                percentageScore: completion.percentageScore,
                feedback: completion.feedback,
                timeSpentMinutes: completion.timeSpentMinutes,
                startedAt: completion.startedAt?.toISOString() ?? null,
                completedAt: completion.completedAt?.toISOString() ?? null,
                gradedBy: completion.gradedBy
                  ? { name: completion.gradedBy.name, role: completion.gradedBy.role }
                  : null,
              }
            : null
        }
        prevLesson={prevLesson}
        nextLesson={nextLesson}
        totalLessons={allLessons.length}
        exercises={exercises.map((e) => ({
          id: e.id,
          title: e.title,
          questionCount: Array.isArray(e.questions) ? e.questions.length : 0,
          done: handedIn.has(e.id),
        }))}
      />
    </>
  );
}
