import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Header from "@/components/Header";
import { AssessmentLevelDetailClient } from "./AssessmentLevelDetailClient";
import { resolveLessons, resolvePromotionTests, visibleCurriculum } from "@/lib/academic/curriculum";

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
    })),
    placements: level.currentPlacements.map((p) => ({
      id: p.id,
      subject: p.subject,
      lessonsCompleted: p.lessonsCompleted,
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
      <Header
        user={{ name: user.name!, email: user.email!, role: user.role }}
        title={`Level ${level.displayLabel}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Assessment Levels", href: "/admin/assessments" },
          { label: level.displayLabel },
        ]}
      />
      <main className="container mx-auto px-4 py-8">
        <AssessmentLevelDetailClient level={levelData} />
      </main>
    </div>
  );
}
