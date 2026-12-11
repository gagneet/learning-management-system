// @featuretrace:tutor-student-scope — Promote a student: 404 outside studentReadWhere (AUD-logic-3).
// Layer: frontend
// Data flow: canReadStudent → placements (centre-scoped)
// @featuretrace:tutor-promotion — Promotion wizard page (template F): centre check, placements, the centre's promotion tests.
// Layer: frontend
// Data flow: centre check → StudentAgeAssessment + resolvePromotionTests (centre curriculum) → PromoteStudentClient
// Related: app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx
//          lib/academic/curriculum.ts
import { withLessonsRequired } from "@/lib/academic/promotion-readiness-db";
import type { ComponentProps } from "react";
import { TuitionSubject } from "@prisma/client";
import { auth } from "@/lib/auth";
import { canReadStudent } from "@/lib/tutor-student-access";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { resolvePromotionTests, visibleCurriculum } from "@/lib/academic/curriculum";
import { PromoteStudentClient } from "./PromoteStudentClient";
import PageCrumb from "@/components/navigation/PageCrumb";
import { FormPage } from "@/components/templates";
import { Banner } from "@/components/ui/Banner";

interface Props {
  params: Promise<{ studentId: string }>;
  searchParams: Promise<{ subject?: string; placementId?: string }>;
}

export default async function PromoteStudentPage({ params, searchParams }: Props) {
  const session = await auth();
  if (!session) redirect("/login");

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
  const { subject, placementId } = await searchParams;
  const subjectFilter = Object.values(TuitionSubject).find((s) => s === subject);

  // Verify student exists and belongs to the same centre
  const student = await prisma.user.findUnique({
    where: { id: studentId, role: "STUDENT" },
    select: {
      id: true,
      name: true,
      email: true,
      dateOfBirth: true,
      centerId: true,
    },
  });

  if (!student) redirect("/dashboard/tutor/students");
  if (user.role !== "SUPER_ADMIN" && student.centerId !== user.centerId) {
    redirect("/dashboard/tutor/students");
  }
  if (!(await canReadStudent(user, studentId))) notFound();

  // Load placements that are PROMOTION_PENDING or readyForPromotion
  const placements = await prisma.studentAgeAssessment.findMany({
    where: {
      studentId,
      ...(placementId ? { id: placementId } : {}),
      status: { not: "ARCHIVED" },
    },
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
    orderBy: { subject: "asc" },
  });

  // Load available promotion tests for the relevant age levels
  const ageIds = [...new Set(placements.map((p) => p.currentAgeId))];
  // The student's centre curriculum: platform tests unless the centre authored its own.
  const promotionTests = resolvePromotionTests(await prisma.agePromotionTest.findMany({
    where: {
      assessmentAgeId: { in: ageIds },
      isActive: true,
      ...visibleCurriculum(student.centerId),
      ...(subjectFilter ? { subject: subjectFilter } : {}),
    },
    include: {
      assessmentAge: {
        select: { displayLabel: true, australianYear: true, ageYear: true, ageMonth: true },
      },
    },
    orderBy: [{ assessmentAge: { ageYear: "asc" } }, { subject: "asc" }],
  }));

  // Chronological age for display
  const today = new Date();
  const chronoAge = student.dateOfBirth
    ? Math.round(
        ((today.getTime() - new Date(student.dateOfBirth).getTime()) /
          (365.25 * 24 * 60 * 60 * 1000)) *
          10
      ) / 10
    : null;

  // questions is a JSON column holding the test's question list.
  type ClientTest = ComponentProps<typeof PromoteStudentClient>["promotionTests"][number];
  const clientTests: ClientTest[] = promotionTests.map((t) => ({
    ...t,
    questions: Array.isArray(t.questions) ? (t.questions as ClientTest["questions"]) : [],
  }));

  return (
    <>
      <PageCrumb href={`/dashboard/tutor/students/${studentId}`} label={student.name} />
      <FormPage
        eyebrow={student.name}
        title="Promotion Assessment"
        description={`Record a promotion test result for ${student.name}${chronoAge ? ` (age ${chronoAge})` : ""}.`}
      >
        {placements.length === 0 ? (
          <Banner tone="info">No active placements found for this student.</Banner>
        ) : promotionTests.length === 0 ? (
          <Banner tone="warning" title="No promotion tests available.">
            No active promotion tests exist for the student&apos;s current assessment levels. Ask your administrator to create promotion tests first.
          </Banner>
        ) : (
          <PromoteStudentClient
            student={{ id: student.id, name: student.name ?? "Student", chronoAge }}
            placements={await withLessonsRequired(placements)}
            promotionTests={clientTests}
            selectedPlacementId={placementId}
            tutorId={user.id}
          />
        )}
      </FormPage>
    </>
  );
}
