// @featuretrace:p7-admin — Assessment levels (template B): curriculum levels with lesson counts, owner (platform or centre), activate switch.
// Layer: router
// Data flow: auth() (admins) → assessmentAge + visible curriculum (platform + this centre) → resolve → AssessmentAdminClient
// Related: lib/academic/curriculum.ts, lib/admin/curriculum-owner.ts, app/admin/assessments/AssessmentAdminClient.tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AssessmentAdminClient } from "./AssessmentAdminClient";
import { resolveLessons, resolvePromotionTests, visibleCurriculum } from "@/lib/academic/curriculum";
import { ownershipCounts } from "@/lib/admin/curriculum-owner";
import { ListPage } from "@/components/templates";

export default async function AdminAssessmentsPage() {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (!["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"].includes(user.role)) {
    redirect("/dashboard");
  }

  const levels = await prisma.assessmentAge.findMany({
    include: {
      _count: {
        select: {
          currentPlacements: user.role === "SUPER_ADMIN" ? true : { where: { centreId: user.centerId } },
        },
      },
      // Platform curriculum plus this centre's own rows (which supersede platform rows).
      lessons: {
        where: { isActive: true, ...visibleCurriculum(user.centerId) },
        select: { assessmentAgeId: true, subject: true, lessonNumber: true, centreId: true },
      },
      promotionTests: {
        where: { isActive: true, ...visibleCurriculum(user.centerId) },
        select: { id: true, assessmentAgeId: true, subject: true, title: true, passingScore: true, centreId: true },
      },
    },
    orderBy: [{ ageYear: "asc" }, { ageMonth: "asc" }],
  });

  const levelsWithStats = levels.map((level) => {
    const lessons = resolveLessons(level.lessons);
    const promotionTests = resolvePromotionTests(level.promotionTests);
    const subjectCounts: Record<string, number> = {};
    for (const lesson of lessons) {
      subjectCounts[lesson.subject] = (subjectCounts[lesson.subject] || 0) + 1;
    }
    return {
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
      subjectLessonCounts: subjectCounts,
      ownership: ownershipCounts([...lessons, ...promotionTests]),
      promotionTests: promotionTests.map(({ id, subject, title, passingScore }) => ({ id, subject, title, passingScore })),
    };
  });

  const totalLessons = levelsWithStats.reduce((sum, l) => sum + l.totalLessons, 0);
  const totalPlacements = levelsWithStats.reduce((sum, l) => sum + l.totalPlacements, 0);
  const activeLevels = levelsWithStats.filter((l) => l.isActive).length;

  return (
    <ListPage
      eyebrow="Curriculum"
      title="Assessment Levels"
      description="Age-band levels with their lessons and promotion tests. Platform curriculum applies everywhere; a centre's own lessons replace the platform ones for that centre."
    >
      <AssessmentAdminClient
        levels={levelsWithStats}
        stats={{
          totalLevels: levelsWithStats.length,
          activeLevels,
          totalLessons,
          totalPlacements,
        }}
      />
    </ListPage>
  );
}
