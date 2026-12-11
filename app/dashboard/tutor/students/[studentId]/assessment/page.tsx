// @featuretrace:tutor-student-scope — A student's tuition assessment: 404 outside studentReadWhere (AUD-logic-3).
// Layer: frontend
// Data flow: canReadStudent → placements (centre-scoped)
// @featuretrace:tutor-assessment — Tutor view of a student's tuition assessment (template C): header, level vs age chart, subject results.
// Layer: frontend
// Data flow: centre check → StudentAgeAssessment (+ lessons, attempts, history) → TutorAssessmentView
// Related: app/dashboard/tutor/students/[studentId]/assessment/TutorAssessmentView.tsx
//          app/dashboard/tutor/students/[studentId]/assessment/report/page.tsx
import { withLessonsRequired } from "@/lib/academic/promotion-readiness-db";
import type { ComponentProps } from "react";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { canReadStudent } from "@/lib/tutor-student-access";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Printer } from "lucide-react";
import type { StudentAssessmentClient } from "./StudentAssessmentClient";
import { TutorAssessmentView } from "./TutorAssessmentView";
import PageCrumb from "@/components/navigation/PageCrumb";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { PageBody, RecordHeader, secondaryButton } from "@/components/templates";

interface Props {
  params: Promise<{ studentId: string }>;
}

export default async function TutorStudentAssessmentPage({ params }: Props) {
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

  const { studentId } = await params;

  // Verify the student exists and belongs to the same centre
  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: {
      id: true,
      name: true,
      email: true,
      dateOfBirth: true,
      centerId: true,
      role: true,
    },
  });

  if (!student || student.role !== "STUDENT") {
    notFound();
  }

  if (user.role !== "SUPER_ADMIN" && student.centerId !== user.centerId) {
    redirect("/dashboard");
  }
  if (!(await canReadStudent(user, studentId))) notFound();
  // The student's own centre (a super admin sees every centre).
  const timeZone = await centreTimezone(student.centerId);

  // Fetch all placements with details
  const placements = await prisma.studentAgeAssessment.findMany({
    where: { studentId, status: { not: "ARCHIVED" } },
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
      initialAge: {
        select: {
          id: true,
          ageYear: true,
          ageMonth: true,
          displayLabel: true,
        },
      },
      placedBy: {
        select: { id: true, name: true, role: true },
      },
      lessonCompletions: {
        include: {
          lesson: {
            select: {
              id: true,
              lessonNumber: true,
              title: true,
              difficultyScore: true,
              estimatedMinutes: true,
            },
          },
        },
        orderBy: { lesson: { lessonNumber: "asc" } },
      },
      historyLog: {
        include: {
          fromAge: { select: { displayLabel: true } },
          toAge: { select: { displayLabel: true } },
          changedBy: { select: { name: true, role: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      promotionAttempts: {
        include: {
          promotionTest: { select: { title: true, subject: true, totalMarks: true, passingScore: true } },
          promotedToAge: { select: { displayLabel: true } },
          gradedBy: { select: { name: true } },
        },
        orderBy: { startedAt: "desc" },
        take: 5,
      },
    },
    orderBy: { subject: "asc" },
  });

  const today = new Date();
  const chronoAge = student.dateOfBirth
    ? Math.round(
        ((today.getTime() - new Date(student.dateOfBirth).getTime()) /
          (365.25 * 24 * 60 * 60 * 1000)) *
          10
      ) / 10
    : null;

  // The client takes plain JSON (dates as ISO strings); this makes the rows exactly that.
  const clientPlacements: ComponentProps<typeof StudentAssessmentClient>["placements"] = JSON.parse(JSON.stringify(await withLessonsRequired(placements)));

  return (
    <PageBody>
      <PageCrumb href={`/dashboard/tutor/students/${studentId}`} label={student.name} />
      <RecordHeader
        name={student.name ?? "Student"}
        crumb={false}
        eyebrow="Tuition assessment"
        meta={[student.email, chronoAge !== null ? `age ${chronoAge}` : null].filter(Boolean).join(" · ")}
        actions={
          <Link href={`/dashboard/tutor/students/${studentId}/assessment/report`} className={secondaryButton}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print Report
          </Link>
        }
      />
      <TutorAssessmentView student={{ id: student.id, name: student.name ?? "Student", chronoAge }} placements={clientPlacements} timeZone={timeZone} />
    </PageBody>
  );
}
