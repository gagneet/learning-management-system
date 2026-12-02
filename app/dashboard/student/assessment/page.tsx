// @featuretrace:student-pages — /dashboard/student/assessment: the student's own levels (Year levels only), lesson map and next promotion test.
// Layer: frontend
// Data flow: auth() → own StudentAgeAssessment rows + the centre's effective lessons (lib/academic/curriculum.ts)
//            → subjectLevels / lessonMap / promotionText → AssessmentView
// Related: components/student-pages/AssessmentView.tsx
//          lib/student-home.ts (subjectLevels), lib/student-pages.ts (lessonMap, promotionText)
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveLessons, visibleCurriculum } from "@/lib/academic/curriculum";
import { studentTier } from "@/lib/student-band";
import { subjectLevels } from "@/lib/student-home";
import { lessonMap, promotionText } from "@/lib/student-pages";
import AssessmentView, { type SubjectMap } from "@/components/student-pages/AssessmentView";

export default async function StudentAssessmentPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const now = new Date();
  const [me, placements] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id }, select: { dateOfBirth: true } }),
    prisma.studentAgeAssessment.findMany({
      where: { studentId: user.id, centreId: user.centerId ?? undefined, status: { notIn: ["ARCHIVED", "COMPLETED"] } },
      select: {
        id: true, subject: true, lessonsCompleted: true, status: true, readyForPromotion: true, currentAgeId: true, centreId: true,
        currentAge: { select: { ageYear: true, ageMonth: true, australianYear: true } },
        lessonCompletions: { select: { lessonId: true, status: true } },
        promotionAttempts: { select: { outcome: true }, orderBy: { startedAt: "desc" }, take: 1 },
      },
      orderBy: { subject: "asc" },
    }),
  ]);
  const dob = me?.dateOfBirth ?? null;

  const lessonsByPlacement = await Promise.all(
    placements.map(async (p) =>
      resolveLessons(
        await prisma.ageAssessmentLesson.findMany({
          where: { assessmentAgeId: p.currentAgeId, subject: p.subject, isActive: true, ...visibleCurriculum(p.centreId) },
          select: { id: true, assessmentAgeId: true, subject: true, lessonNumber: true, centreId: true, title: true },
          orderBy: { lessonNumber: "asc" },
        }),
      ),
    ),
  );

  const levels = subjectLevels(placements, dob, now);
  const subjects: SubjectMap[] = levels.map((l, i) => {
    const p = placements[i];
    return {
      ...l,
      lessons: lessonMap(lessonsByPlacement[i], p.lessonCompletions).map(({ id, lessonNumber, title, state }) => ({ id, lessonNumber, title, state })),
      promotion: promotionText(l, p.promotionAttempts[0]?.outcome ?? null),
    };
  });

  return <AssessmentView tier={studentTier(dob, now)} subjects={subjects} />;
}
