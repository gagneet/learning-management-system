// @featuretrace:lesson-plans — LP-5c: a tutor suggests a change to the lesson their centre uses, in the plan editor; a leader decides it in Approvals.
// Layer: frontend
// Data flow: auth() (tutor) → AgeAssessmentLesson (platform → the centre's copy if any) → lessonPlanOf → LessonPlanEditor → POST /api/v1/lessons/[lessonId]/suggestions (centre-scoped)
// Related: app/api/v1/lessons/[lessonId]/suggestions/route.ts
//          components/curriculum/LessonPlanEditor.tsx
//          components/curriculum/LessonPlanButton.tsx
// Tests: tests/api/lesson-suggest-page.test.ts
import { notFound, redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { lessonPlanOf } from "@/lib/curriculum/lesson-plan";
import { PLAN_LESSON_SELECT } from "@/lib/curriculum/lesson-plan-db";
import { blankPlan, questionWording } from "@/lib/curriculum/centre-lessons";
import { SUGGESTERS } from "@/lib/curriculum/lesson-suggestions";
import { editorCentre } from "@/lib/curriculum/centre-lessons-db";
import LessonPlanEditor from "@/components/curriculum/LessonPlanEditor";
import PageCrumb from "@/components/navigation/PageCrumb";
import Link from "next/link";

const SELECT = {
  ...PLAN_LESSON_SELECT,
  exercises: { where: { isActive: true }, orderBy: { sequenceOrder: "asc" }, take: 1, select: { questions: true } },
} satisfies Prisma.AgeAssessmentLessonSelect;

export default async function SuggestLessonChangePage({ params }: { params: Promise<{ lessonId: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const centreId = session.user.centerId ?? null;
  const { lessonId } = await params;
  if (!centreId) redirect("/dashboard");

  const row = await prisma.ageAssessmentLesson.findFirst({ where: { id: lessonId, isActive: true, OR: [{ centreId: null }, { centreId }] }, select: SELECT });
  if (!row) notFound();
  // The lesson the centre uses: its own copy when it has one.
  const target =
    row.centreId === null
      ? ((await prisma.ageAssessmentLesson.findFirst({
          where: { assessmentAgeId: row.assessmentAgeId, subject: row.subject, lessonNumber: row.lessonNumber, centreId, isActive: true },
          select: SELECT,
        })) ?? row)
      : row;
  // Leaders change the lesson themselves.
  if (editorCentre(session)) redirect(`/admin/assessments/${target.assessmentAgeId}/lessons/${target.id}`);
  if (!SUGGESTERS.has(session.user.role)) redirect("/dashboard");

  return (
    <main id="main-content" className="scroll-mt-20 container mx-auto flex max-w-4xl flex-col gap-4 px-4 py-8">
      <PageCrumb label={`Suggest a change: ${target.title}`} />
      <header>
        <p className="font-mono text-xs text-ink-3 dark:text-gray-400">Lesson {target.lessonNumber}</p>
        <h1 className="text-xl font-semibold text-ink dark:text-white">Suggest a change to {target.title}</h1>
      </header>
      <p className="text-sm text-ink-2 dark:text-gray-300">
        Change what you would teach differently and say why. Your supervisor or centre admin accepts or declines it under Approvals; nothing
        changes for your students until then. <Link href="/dashboard/tutor/suggestions" className="font-semibold underline underline-offset-4">See my suggestions</Link>
      </p>
      <LessonPlanEditor
        action={`/api/v1/lessons/${target.id}/suggestions`}
        method="POST"
        submitLabel="Send suggestion"
        doneMessage="Sent. Your supervisor or centre admin will look at it."
        title={target.title}
        plan={lessonPlanOf(target) ?? blankPlan(target.estimatedMinutes)}
        quickCheck={questionWording(target.exercises[0]?.questions)}
        noteLabel="Why this change? (optional)"
      />
    </main>
  );
}
