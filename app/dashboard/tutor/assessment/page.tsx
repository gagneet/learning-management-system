// @featuretrace:tutor-student-scope — Assessment Grid: the students studentReadWhere allows (AUD-logic-3).
// Layer: frontend
// Data flow: studentReadWhere → User + placements (centre-scoped)
// @featuretrace:assessment-grid — Assessment Grid (template G): KPI strip, then the heat grid of students × subjects.
// Layer: frontend
// Data flow: auth() → prisma (centre students + non-archived placements, active classes) → ageGap/ageBand/gridKpis → AssessmentGridClient
// Related: app/dashboard/tutor/assessment/AssessmentGridClient.tsx
//          lib/assessment-grid.ts
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { studentReadWhere } from "@/lib/tutor-student-access";
import { AssessmentGridClient } from "./AssessmentGridClient";
import { AnalyticsPage } from "@/components/templates";
import { ageBand as ageBandLabel, ageGap, gridKpis } from "@/lib/assessment-grid";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { ageOneDecimal } from "@/lib/profile-rules";

export default async function TutorAssessmentGridPage() {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (
    user.role !== "TEACHER" &&
    user.role !== "CENTER_ADMIN" &&
    user.role !== "CENTER_SUPERVISOR" &&
    user.role !== "SUPER_ADMIN"
  ) {
    redirect("/dashboard");
  }

  const centreId = user.role === "SUPER_ADMIN" ? undefined : user.centerId;

  // Fetch students with their placements for the assessment grid: the centre's, or a tutor's own while the centre
  // keeps tutors to their own students (AUD-logic-3).
  const students = await prisma.user.findMany({
    where: await studentReadWhere(user),
    include: {
      studentAgeAssessments: {
        where: { status: { not: "ARCHIVED" } },
        include: {
          currentAge: {
            select: {
              id: true,
              ageYear: true,
              ageMonth: true,
              displayLabel: true,
              australianYear: true,
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  // Fetch available classes for filter dropdown
  const classes = await prisma.classCohort.findMany({
    where: {
      ...(centreId ? { centreId } : {}),
      isActive: true,
    },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  // Calculate chronological ages and assessment grid data
  const now = new Date();
  const timeZone = await centreTimezone(user.centerId);
  const SUBJECTS = ["ENGLISH", "MATHEMATICS", "SCIENCE", "STEM", "READING", "WRITING"] as const;

  const gridData = students.map((student) => {
    const chronoAge = ageOneDecimal(student.dateOfBirth, now, timeZone);

    const placements: Record<string, {
      ageYear: number;
      ageMonth: number;
      displayLabel: string;
      australianYear: string | null;
      currentLessonNumber: number;
      lessonsCompleted: number;
      status: string;
      readyForPromotion: boolean;
      ageGap: number | null;
      ageBand: string | null;
    } | null> = {};

    for (const subject of SUBJECTS) {
      const placement = student.studentAgeAssessments.find((p) => p.subject === subject);
      if (!placement) {
        placements[subject] = null;
        continue;
      }
      const gap = chronoAge !== null
        ? ageGap(chronoAge, placement.currentAge.ageYear, placement.currentAge.ageMonth)
        : null;
      placements[subject] = {
        ageYear: placement.currentAge.ageYear,
        ageMonth: placement.currentAge.ageMonth,
        displayLabel: placement.currentAge.displayLabel,
        australianYear: placement.currentAge.australianYear ?? null,
        currentLessonNumber: placement.currentLessonNumber,
        lessonsCompleted: placement.lessonsCompleted,
        status: placement.status,
        readyForPromotion: placement.readyForPromotion,
        ageGap: gap,
        ageBand: gap !== null ? ageBandLabel(gap) : null,
      };
    }

    return {
      id: student.id,
      name: student.name ?? "Unknown",
      dateOfBirth: student.dateOfBirth ? student.dateOfBirth.toISOString().split("T")[0] : null,
      chronologicalAge: chronoAge,
      placements,
    };
  });

  const k = gridKpis(gridData, [...SUBJECTS]);

  return (
    <AnalyticsPage
      eyebrow="Assessment"
      title="Assessment Grid"
      description="Every student against every subject: their current level, coloured by how far it sits from their age."
      kpis={[
        { label: "Students", value: k.students, delta: `${k.placed} placed in at least 1 subject`, trend: "none" },
        { label: "Ready to promote", value: k.ready, delta: "Subject placements", trend: "none" },
        { label: "Below level", value: k.below, delta: "Below or significantly below", trend: "none" },
      ]}
    >
      <AssessmentGridClient initialData={gridData} subjects={[...SUBJECTS]} classes={classes} />
    </AnalyticsPage>
  );
}
