// @featuretrace:tutor-student-scope — Assessment report: 404 outside studentReadWhere (AUD-logic-3).
// Layer: frontend
// Data flow: canReadStudent → placements + history (centre-scoped)
// @featuretrace:tutor-assessment — Printable assessment report (template H): staff in the student's centre, or the student's parent.
// Layer: frontend
// Data flow: RBAC + centre / parent check → StudentAgeAssessment (+ lessons, attempts, history) → AssessmentReportClient
// Related: app/dashboard/tutor/students/[studentId]/assessment/report/AssessmentReportClient.tsx
import { formatInZone } from "@/lib/academic/timezone";
import { withLessonsRequired } from "@/lib/academic/promotion-readiness-db";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { canReadStudent } from "@/lib/tutor-student-access";
import { prisma } from "@/lib/prisma";
import { AssessmentReportClient } from "./AssessmentReportClient";
import PageCrumb from "@/components/navigation/PageCrumb";
import { centreTimezone } from "@/lib/academic/route-helpers";

interface Props {
  params: Promise<{ studentId: string }>;
}

export default async function AssessmentReportPage({ params }: Props) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  const allowedRoles = ["TEACHER", "CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN", "PARENT"];
  if (!allowedRoles.includes(user.role)) {
    redirect("/dashboard");
  }

  const { studentId } = await params;

  const student = await prisma.user.findUnique({
    where: { id: studentId },
    include: {
      academicProfile: true,
      center: { select: { name: true } },
    },
  });

  if (!student || student.role !== "STUDENT") {
    notFound();
  }

  // PARENT role: verify the student is one of their children
  if (user.role === "PARENT") {
    if (student.parentId !== user.id) {
      redirect("/dashboard");
    }
  } else if (user.role !== "SUPER_ADMIN") {
    // All other non-super-admin roles must share the same centre
    if (student.centerId !== user.centerId) {
      redirect("/dashboard");
    }
  }
  if (!(await canReadStudent(user, studentId))) notFound();

  const placements = await prisma.studentAgeAssessment.findMany({
    where: { studentId, status: { not: "ARCHIVED" } },
    include: {
      currentAge: true,
      initialAge: true,
      placedBy: { select: { name: true, role: true } },
      lessonCompletions: {
        include: {
          lesson: {
            select: {
              lessonNumber: true,
              title: true,
              difficultyScore: true,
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
        take: 10,
      },
      promotionAttempts: {
        include: {
          promotionTest: {
            select: { title: true, subject: true, totalMarks: true, passingScore: true },
          },
          promotedToAge: { select: { displayLabel: true } },
        },
        orderBy: { startedAt: "desc" },
        take: 5,
      },
    },
    orderBy: { subject: "asc" },
  });

  // The student's own centre (a super admin or parent sees it on that centre's calendar).
  const timeZone = await centreTimezone(student.centerId);
  const reportDate = formatInZone(new Date(), timeZone, "longDate");

  return (
    <>
      <PageCrumb href={`/dashboard/tutor/students/${studentId}`} label={student.name} />
      <AssessmentReportClient
        student={{
          id: student.id,
          name: student.name ?? "Unknown Student",
          email: student.email,
          academicProfile: student.academicProfile
            ? {
                chronologicalAge: student.academicProfile.chronologicalAge,
                readingAge: student.academicProfile.readingAge,
                numeracyAge: student.academicProfile.numeracyAge,
                spellingAge: student.academicProfile.spellingAge,
              }
            : null,
          center: { name: student.center.name },
        }}
        placements={(await withLessonsRequired(placements)).map((p) => ({
          id: p.id,
          subject: p.subject,
          lessonsCompleted: p.lessonsCompleted,
          lessonsRequired: p.lessonsRequired,
          status: p.status,
          readyForPromotion: p.readyForPromotion,
          placedAt: p.placedAt.toISOString(),
          placementMethod: p.placementMethod,
          placementNotes: p.placementNotes,
          currentAge: {
            displayLabel: p.currentAge.displayLabel,
            australianYear: p.currentAge.australianYear,
          },
          initialAge: p.initialAge
            ? { displayLabel: p.initialAge.displayLabel }
            : null,
          placedBy: { name: p.placedBy.name, role: p.placedBy.role },
          lessonCompletions: p.lessonCompletions.map((lc) => ({
            status: lc.status,
            lesson: {
              lessonNumber: lc.lesson.lessonNumber,
              title: lc.lesson.title,
              difficultyScore: lc.lesson.difficultyScore,
            },
          })),
          historyLog: p.historyLog.map((h) => ({
            changeType: h.changeType,
            reason: h.reason,
            testScore: h.testScore,
            createdAt: h.createdAt.toISOString(),
            fromAge: h.fromAge ? { displayLabel: h.fromAge.displayLabel } : null,
            toAge: { displayLabel: h.toAge.displayLabel },
            changedBy: { name: h.changedBy.name, role: h.changedBy.role },
          })),
          promotionAttempts: p.promotionAttempts.map((pa) => ({
            outcome: pa.outcome,
            percentageScore: pa.percentageScore,
            startedAt: pa.startedAt.toISOString(),
            promotionTest: pa.promotionTest
              ? {
                  title: pa.promotionTest.title,
                  totalMarks: pa.promotionTest.totalMarks,
                  passingScore: pa.promotionTest.passingScore,
                }
              : null,
            promotedToAge: pa.promotedToAge
              ? { displayLabel: pa.promotedToAge.displayLabel }
              : null,
          })),
        }))}
        reportGeneratedBy={{ name: user.name ?? null, role: user.role }}
        reportDate={reportDate}
        timeZone={timeZone}
        canShare={user.role !== "PARENT" && student.parentId !== null}
      />
    </>
  );
}
