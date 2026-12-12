// @featuretrace:lesson-plans — LP-5: one level lesson for a centre leader: the platform plan with Copy to my centre, or the centre's copy in the editor.
// Layer: frontend
// Data flow: auth() (leader) → AgeAssessmentLesson (platform or own centre) → lessonPlanOf / platformChanged → LessonPlanView | LessonPlanEditor + CentreLessonActions (centre-scoped)
// Related: components/curriculum/LessonPlanEditor.tsx
//          components/curriculum/CentreLessonActions.tsx
//          lib/curriculum/centre-lessons.ts
//          lib/curriculum/centre-lessons-db.ts
// Tests: tests/api/centre-lesson-page.test.ts
import { notFound, redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { lessonPlanOf, passageOf } from "@/lib/curriculum/lesson-plan";
import { PLAN_LESSON_SELECT } from "@/lib/curriculum/lesson-plan-db";
import { blankPlan, platformChanged, questionWording } from "@/lib/curriculum/centre-lessons";
import { editorCentre } from "@/lib/curriculum/centre-lessons-db";
import { TERMS } from "@/lib/curriculum/terms";
import LessonPlanView from "@/components/curriculum/LessonPlanView";
import LessonPlanEditor from "@/components/curriculum/LessonPlanEditor";
import CentreLessonActions from "@/components/curriculum/CentreLessonActions";
import PageCrumb from "@/components/navigation/PageCrumb";
import { Banner } from "@/components/ui/Banner";
import { Card } from "@/components/ui/Card";

const LEADERS = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"];

const SELECT = {
  ...PLAN_LESSON_SELECT,
  isActive: true,
  exercises: { where: { isActive: true }, orderBy: { sequenceOrder: "asc" }, take: 1, select: { questions: true } },
} satisfies Prisma.AgeAssessmentLessonSelect;

export default async function CentreLessonPage({ params, searchParams }: {
  params: Promise<{ levelId: string; lessonId: string }>;
  searchParams: Promise<{ platform?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!LEADERS.includes(session.user.role)) redirect("/dashboard");
  const { levelId, lessonId } = await params;
  const { platform: showPlatform } = await searchParams;
  const myCentre = session.user.centerId ?? null;
  const centreId = editorCentre(session);
  const levelHref = `/admin/assessments/${levelId}`;

  const row = await prisma.ageAssessmentLesson.findUnique({ where: { id: lessonId }, select: SELECT });
  if (!row || !row.isActive || row.assessmentAgeId !== levelId || (row.centreId !== null && row.centreId !== myCentre)) notFound();
  const key = { assessmentAgeId: row.assessmentAgeId, subject: row.subject, lessonNumber: row.lessonNumber };

  // A platform lesson: the centre's own copy, when there is one, is the lesson it uses; open that (unless the platform version was asked for).
  const isPlatform = row.centreId === null;
  const copy = isPlatform && myCentre ? await prisma.ageAssessmentLesson.findFirst({ where: { ...key, centreId: myCentre, isActive: true }, select: { id: true } }) : null;
  if (copy && showPlatform !== "1") redirect(`${levelHref}/lessons/${copy.id}`);
  // The centre's own lesson: the platform lesson it replaces, if any.
  const platform = isPlatform ? null : await prisma.ageAssessmentLesson.findFirst({ where: { ...key, centreId: null, isActive: true }, select: PLAN_LESSON_SELECT });
  const changed = platform !== null && platformChanged(row.contentData, lessonPlanOf(platform));
  const plan = lessonPlanOf(row);
  const planCard = (
    <Card className="p-5">
      {plan ? <LessonPlanView plan={plan} passage={passageOf(plan)} /> : <p className="text-sm text-ink-2 dark:text-gray-300">This lesson has no {TERMS.lessonPlan.toLowerCase()} yet.</p>}
    </Card>
  );

  return (
    <main id="main-content" className="scroll-mt-20 container mx-auto flex max-w-4xl flex-col gap-4 px-4 py-8">
      <PageCrumb label={row.title} />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-ink-3 dark:text-gray-400">
            Lesson {row.lessonNumber} · {isPlatform ? "Platform version" : platform ? "Your centre's copy" : "Your centre's lesson"}
          </p>
          <h1 className="text-xl font-semibold text-ink dark:text-white">{row.title}</h1>
        </div>
        {centreId && isPlatform && !copy && <CentreLessonActions kind="copy" lessonId={row.id} levelHref={levelHref} label="Copy to my centre" />}
        {centreId && platform && (
          <CentreLessonActions kind="revert" lessonId={row.id} levelHref={levelHref} label="Use the platform version"
            confirmText="Use the platform version again? Your centre's changes to this lesson stop being used. Work already marked keeps its record." />
        )}
        {centreId && !isPlatform && !platform && (
          <CentreLessonActions kind="revert" lessonId={row.id} levelHref={levelHref} label="Remove this lesson"
            confirmText="Remove this lesson from the level? The level has one lesson fewer for promotion. Work already marked keeps its record." />
        )}
      </header>
      {isPlatform && copy && <Banner tone="info">This is the platform version. Your centre uses its own copy.</Banner>}
      {isPlatform && !copy && centreId && (
        <p className="text-sm text-ink-2 dark:text-gray-300">
          Copy this lesson to your centre to change its {TERMS.lessonPlan.toLowerCase()}, {TERMS.quickCheck} wording and resources. Other centres keep the platform version.
        </p>
      )}
      {changed && (
        <Banner tone="warning" title="Platform version changed." action={<a href={`${levelHref}/lessons/${platform.id}?platform=1`}>See the platform version</a>}>
          The platform lesson was updated after your centre copied it. Your copy has not changed.
        </Banner>
      )}
      {!isPlatform && centreId ? (
        <LessonPlanEditor
          action={`/api/v1/lessons/${row.id}/plan`}
          method="PUT"
          submitLabel="Save lesson"
          doneMessage="Saved. Your centre's tutors and students now see this version."
          title={row.title}
          plan={plan ?? blankPlan(row.estimatedMinutes)}
          quickCheck={questionWording(row.exercises[0]?.questions)}
        />
      ) : (
        planCard
      )}
    </main>
  );
}
