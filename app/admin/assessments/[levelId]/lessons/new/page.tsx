// @featuretrace:lesson-plans — LP-5b: a leader writes a new lesson for a level and subject (the next free number) in the plan editor.
// Layer: frontend
// Data flow: auth() (leader) → AgeAssessmentLesson numbers (visibleCurriculum + resolveLessons) → nextLessonNumber → LessonPlanEditor → POST /api/v1/assessment-levels/[id]/lessons (centre-scoped)
// Related: components/curriculum/LessonPlanEditor.tsx
//          app/api/v1/assessment-levels/[id]/lessons/route.ts
//          lib/curriculum/centre-lessons.ts
// Tests: tests/api/centre-new-lesson.test.ts
import { notFound, redirect } from "next/navigation";
import type { TuitionSubject } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveLessons, visibleCurriculum } from "@/lib/academic/curriculum";
import { blankPlan, nextLessonNumber } from "@/lib/curriculum/centre-lessons";
import { editorCentre } from "@/lib/curriculum/centre-lessons-db";
import LessonPlanEditor from "@/components/curriculum/LessonPlanEditor";
import PageCrumb from "@/components/navigation/PageCrumb";
import { Banner } from "@/components/ui/Banner";

const SUBJECTS: TuitionSubject[] = ["ENGLISH", "MATHEMATICS", "SCIENCE", "STEM", "READING", "WRITING"];
const subjectName = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

export default async function NewCentreLessonPage({ params, searchParams }: {
  params: Promise<{ levelId: string }>;
  searchParams: Promise<{ subject?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  const { levelId } = await params;
  const levelHref = `/admin/assessments/${levelId}`;
  // Centre leaders write their centre's lessons; platform lessons stay with the super admin (written in code).
  const centreId = session.user.role === "SUPER_ADMIN" ? null : editorCentre(session);
  if (!centreId) redirect(levelHref);
  const asked = (await searchParams).subject;
  const subject = SUBJECTS.find((s) => s === asked);
  const level = await prisma.assessmentAge.findUnique({ where: { id: levelId }, select: { id: true, displayLabel: true } });
  if (!level || !subject) notFound();

  const lessons = resolveLessons(
    await prisma.ageAssessmentLesson.findMany({
      where: { assessmentAgeId: levelId, subject, isActive: true, ...visibleCurriculum(centreId) },
      select: { assessmentAgeId: true, subject: true, lessonNumber: true, centreId: true, estimatedMinutes: true },
    }),
  );
  const lessonNumber = nextLessonNumber(lessons.map((l) => l.lessonNumber));
  const minutes = lessons[0]?.estimatedMinutes ?? 45;

  return (
    <main id="main-content" className="scroll-mt-20 container mx-auto flex max-w-4xl flex-col gap-4 px-4 py-8">
      <PageCrumb label="New lesson" />
      <header>
        <p className="font-mono text-xs text-ink-3 dark:text-gray-400">{level.displayLabel} · {subjectName(subject)}{lessonNumber ? ` · Lesson ${lessonNumber}` : ""}</p>
        <h1 className="text-xl font-semibold text-ink dark:text-white">Write a new lesson</h1>
      </header>
      {lessonNumber === null ? (
        <Banner tone="warning">This level already has 25 {subjectName(subject)} lessons, the most it can have.</Banner>
      ) : (
        <>
          <p className="text-sm text-ink-2 dark:text-gray-300">
            The lesson is for your centre only. It becomes lesson {lessonNumber}, so a student at this level needs to master
            {" "}{lessons.length + 1} lessons instead of {lessons.length} before the promotion test. It has {minutes} minutes.
          </p>
          <LessonPlanEditor
            action={`/api/v1/assessment-levels/${levelId}/lessons`}
            method="POST"
            submitLabel="Add lesson"
            doneMessage="Added."
            title=""
            plan={blankPlan(minutes)}
            quickCheck={null}
            extra={{ subject, lessonNumber, estimatedMinutes: minutes }}
            openAfter={`${levelHref}/lessons`}
          />
        </>
      )}
    </main>
  );
}
