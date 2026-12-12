import { withLessonsRequired } from "@/lib/academic/promotion-readiness-db";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AssessmentLevelDetailClient } from "./AssessmentLevelDetailClient";
import { resolveLessons, resolvePromotionTests, visibleCurriculum } from "@/lib/academic/curriculum";
import PageCrumb from "@/components/navigation/PageCrumb";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { editorCentre } from "@/lib/curriculum/centre-lessons-db";
import { canEditCurriculumRow } from "@/lib/academic/curriculum";
import type { TestQuestion } from "./LevelTestEditForm";

export default async function AssessmentLevelDetailPage({
  params,
}: {
  params: Promise<{ levelId: string }>;
}) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (!["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"].includes(user.role)) {
    redirect("/dashboard");
  }

  const { levelId } = await params;

  // Fetch the specific AssessmentAge level with all related data
  const level = await prisma.assessmentAge.findUnique({
    where: { id: levelId },
    include: {
      lessons: {
        where: { isActive: true, ...visibleCurriculum(user.centerId) },
        orderBy: [{ subject: "asc" }, { lessonNumber: "asc" }],
        select: {
          id: true,
          assessmentAgeId: true,
          centreId: true,
          exercises: { select: { id: true }, orderBy: { sequenceOrder: "asc" } },
          subject: true,
          lessonNumber: true,
          title: true,
          description: true,
          difficultyScore: true,
          estimatedMinutes: true,
          curriculumCode: true,
          strandArea: true,
          isActive: true,
          createdAt: true,
        },
      },
      promotionTests: {
        where: visibleCurriculum(user.centerId),
        orderBy: [{ subject: "asc" }],
        select: {
          id: true,
          assessmentAgeId: true,
          centreId: true,
          subject: true,
          title: true,
          description: true,
          totalMarks: true,
          passingScore: true,
          excellenceScore: true,
          timeLimit: true,
          isAutoGraded: true,
          isActive: true,
          createdAt: true,
          questions: true,
          _count: { select: { attempts: true } },
        },
      },
      currentPlacements: {
        where: {
          status: { not: "ARCHIVED" },
          ...(user.role === "SUPER_ADMIN" ? {} : { centreId: user.centerId }),
        },
        orderBy: { placedAt: "desc" },
        take: 50,
        select: {
          id: true,
          subject: true,
          centreId: true,
          currentAgeId: true,
          lessonsCompleted: true,
          currentLessonNumber: true,
          readyForPromotion: true,
          status: true,
          placedAt: true,
          student: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
      _count: {
        select: {
          currentPlacements: {
            where: {
              status: { not: "ARCHIVED" },
              ...(user.role === "SUPER_ADMIN" ? {} : { centreId: user.centerId }),
            },
          },
        },
      },
    },
  });

  if (!level) {
    notFound();
  }

  // Centre-authored rows supersede platform rows with the same key.
  const lessons = resolveLessons(level.lessons);
  const promotionTests = resolvePromotionTests(level.promotionTests);

  // Group lessons by subject
  const lessonsBySubject: Record<string, typeof lessons> = {};
  for (const lesson of lessons) {
    if (!lessonsBySubject[lesson.subject]) {
      lessonsBySubject[lesson.subject] = [];
    }
    lessonsBySubject[lesson.subject].push(lesson);
  }

  // Serialise for client component
  const levelData = {
    id: level.id,
    ageYear: level.ageYear,
    ageMonth: level.ageMonth,
    displayLabel: level.displayLabel,
    australianYear: level.australianYear,
    description: level.description,
    isActive: level.isActive,
    createdAt: level.createdAt.toISOString(),
    totalLessons: lessons.length,
    totalPromotionTests: promotionTests.length,
    totalPlacements: level._count.currentPlacements,
    lessonsBySubject: Object.fromEntries(
      Object.entries(lessonsBySubject).map(([subject, lessons]) => [
        subject,
        lessons.map((l) => ({
          id: l.id,
          subject: l.subject,
          lessonNumber: l.lessonNumber,
          title: l.title,
          description: l.description,
          difficultyScore: l.difficultyScore,
          estimatedMinutes: l.estimatedMinutes,
          curriculumCode: l.curriculumCode,
          strandArea: l.strandArea,
          exerciseIds: l.exercises.map((e) => e.id),
          centreOwned: l.centreId !== null,
          isActive: l.isActive,
          createdAt: l.createdAt.toISOString(),
        })),
      ])
    ),
    promotionTests: promotionTests.map((t) => ({
      id: t.id,
      subject: t.subject,
      title: t.title,
      description: t.description,
      totalMarks: t.totalMarks,
      passingScore: t.passingScore,
      excellenceScore: t.excellenceScore,
      timeLimit: t.timeLimit,
      isAutoGraded: t.isAutoGraded,
      isActive: t.isActive,
      createdAt: t.createdAt.toISOString(),
      attemptCount: t._count.attempts,
      centreOwned: t.centreId !== null,
      // Staff-only page (leaders and super admin): the answer key is theirs to edit.
      questions: (Array.isArray(t.questions) ? t.questions : []) as TestQuestion[],
    })),
    placements: (await withLessonsRequired(level.currentPlacements)).map((p) => ({
      id: p.id,
      subject: p.subject,
      lessonsCompleted: p.lessonsCompleted,
      lessonsRequired: p.lessonsRequired,
      currentLessonNumber: p.currentLessonNumber,
      readyForPromotion: p.readyForPromotion,
      status: p.status,
      placedAt: p.placedAt.toISOString(),
      student: {
        id: p.student.id,
        name: p.student.name ?? "Unknown",
        email: p.student.email,
      },
    })),
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <PageCrumb label={level.australianYear ? `${level.displayLabel} (${level.australianYear})` : level.displayLabel} />
      <main id="main-content" className="scroll-mt-20 container mx-auto px-4 py-8">
        <AssessmentLevelDetailClient
          level={levelData}
          canWriteLessons={user.role !== "SUPER_ADMIN" && editorCentre(session) !== null}
          // AUD-ui-5: super admin edits platform tests; a leader edits the centre's copy (lib/academic/curriculum.ts).
          canEditTests={canEditCurriculumRow(session, user.role === "SUPER_ADMIN" ? null : (user.centerId ?? null), "test")}
          isSuperAdmin={user.role === "SUPER_ADMIN"}
          timeZone={await centreTimezone(user.centerId)}
        />
      </main>
    </div>
  );
}
