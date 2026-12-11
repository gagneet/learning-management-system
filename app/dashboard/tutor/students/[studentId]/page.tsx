// @featuretrace:tutor-student-scope — A tutor opens any student in the centre unless the centre switch keeps them to their own; the
// own-student actions (Checks, Set homework, Advance or repeat) show only for the student's own tutors (AUD-logic-3).
// Layer: frontend
// Data flow: canReadStudent (404 outside) + isTutorsStudent (actions) → the record (centre-scoped)
// @featuretrace:tutor-student-profile — A student's record (template C): header with levels and a star, subject level cards, notes timeline, plan and recognition history.
// @featuretrace:mastery-rules — "Advance or repeat for this student": the tutor's pass mark / time factor for one student (WF-3g).
// Layer: frontend
// Data flow: tenancy guard → User + placements + notes + sessions (plan items) + stars + homework / attendance … → RecordHeader + StudentProfileClient (tabs in the URL) (centre-scoped)
// Related: app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx
//          components/tutoring/GiveStar.tsx
//          lib/tutor-students.ts
//          lib/rewards/load.ts (starsForStudent)
import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { ClipboardCheck, NotebookPen } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { canReadStudent, isTutorsStudent } from "@/lib/tutor-student-access";
import { badgeAwardArgs, toBadgeView } from "@/lib/gamification-utils";
import { starsForStudent } from "@/lib/rewards/load";
import { chronoAge, levelCards, schoolYearLabel } from "@/lib/tutor-students";
import { withLessonsRequired } from "@/lib/academic/promotion-readiness-db";
import { FormSection, PageBody, RecordHeader, secondaryButton } from "@/components/templates";
import MasteryRulesForm from "@/components/tutoring/MasteryRulesForm";
import { readOverride, studentBand } from "@/lib/tutoring/mastery-rules";
import { centreMasteryRules } from "@/lib/tutoring/mastery-rules-db";
import { SubjectChip } from "@/components/ui/Chip";
import GiveStar from "@/components/tutoring/GiveStar";
import { StudentProfileClient } from "./StudentProfileClient";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone, zonedParts } from "@/lib/academic/timezone";

interface StudentProfilePageProps {
  params: Promise<{
    studentId: string;
  }>;
}

export default async function StudentProfilePage({ params }: StudentProfilePageProps) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (user.role !== "TEACHER" && user.role !== "CENTER_ADMIN" && user.role !== "CENTER_SUPERVISOR") {
    redirect("/dashboard");
  }

  const { studentId } = await params;

  // Tenancy guard before loading any student data.
  const target = await prisma.user.findUnique({
    where: { id: studentId },
    select: { role: true, centerId: true },
  });
  if (!target || target.role !== "STUDENT" || target.centerId !== user.centerId) {
    notFound();
  }
  // AUD-logic-3 (owner, 2026-12-11): a tutor opens any student in the centre, unless the centre keeps tutors to their own.
  if (!(await canReadStudent(user, studentId))) notFound();
  // Recording work (checks, homework, a student's pass mark) stays with the student's own tutors.
  const teachesThem = user.role !== "TEACHER" || (await isTutorsStudent(user.id, user.centerId, studentId));

  // Fetch comprehensive student data
  const [
    student,
    academicProfile,
    badgeAwards,
    gamificationProfile,
    enrollments,
    assessments,
    goals,
    awards,
    notes,
    sessions,
    homeworkAssignments,
    attendance,
    traits,
    placements,
    stars,
    plans,
  ] = await Promise.all([
    // Basic student info
    prisma.user.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        dateOfBirth: true,
        foundationYear: true,
        ageTier: true,
        createdAt: true,
      },
    }),

    // Academic Profile
    prisma.academicProfile.findUnique({
      where: { userId: studentId },
    }),

    prisma.badgeAward.findMany({ ...badgeAwardArgs, where: { userId: studentId, badge: { isActive: true } } }),

    // Gamification Profile with awards
    prisma.gamificationProfile.findUnique({
      where: { userId: studentId },
      include: {
        achievements: {
          orderBy: { earnedAt: "desc" },
        },
      },
    }),

    // Enrollments with progress
    prisma.enrollment.findMany({
      where: { userId: studentId },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            teacher: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        enrolledAt: "desc",
      },
    }),

    // Student Assessments (subject-level assessments)
    prisma.subjectAssessment.findMany({
      where: { studentId },
      include: {
        course: {
          select: {
            title: true,
          },
        },
      },
      orderBy: {
        lastAssessedAt: "desc",
      },
      take: 20,
    }),

    // Student Goals
    prisma.studentGoal.findMany({
      where: { studentId },
      orderBy: {
        createdAt: "desc",
      },
    }),

    // Award Redemptions
    prisma.awardRedemption.findMany({
      where: {
        studentId,
      },
      include: {
        award: true,
      },
      orderBy: {
        redeemedAt: "desc",
      },
      take: 20,
    }),

    // Tutor Notes
    prisma.tutorNote.findMany({
      where: { studentId },
      include: {
        tutor: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 50,
    }),

    // Session History
    prisma.studentSessionEnrollment.findMany({
      where: { studentId },
      include: {
        session: {
          select: {
            id: true,
            title: true,
            startTime: true,
            endTime: true,
            status: true,
            sessionMode: true,
            tutor: {
              select: {
                name: true,
              },
            },
          },
        },
        course: {
          select: {
            title: true,
          },
        },
      },
      orderBy: {
        session: {
          startTime: "desc",
        },
      },
      take: 30,
    }),

    // Homework History
    prisma.homeworkAssignment.findMany({
      where: { studentId },
      include: {
        course: {
          select: {
            title: true,
          },
        },
        exercise: {
          select: {
            title: true,
          },
        },
        assignedBy: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 50,
    }),

    // Attendance Records
    prisma.attendanceRecord.findMany({
      where: { studentId },
      include: {
        session: {
          select: {
            id: true,
            title: true,
            startTime: true,
          },
        },
        markedBy: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        session: {
          startTime: "desc",
        },
      },
      take: 50,
    }),

    // Student Strengths & Weaknesses
    prisma.studentStrengthWeakness.findMany({
      where: { studentId },
      include: {
        course: {
          select: {
            title: true,
          },
        },
        identifier: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    }),

    // Current level per subject (the subject level cards).
    prisma.studentAgeAssessment.findMany({
      where: { studentId },
      select: {
        subject: true, centreId: true, currentAgeId: true, lessonsCompleted: true, readyForPromotion: true, status: true,
        currentAge: { select: { displayLabel: true, australianYear: true, ageYear: true, ageMonth: true } },
      },
    }),

    starsForStudent(studentId, 20),

    // Plan history: the session plans built for this student, newest first.
    prisma.studentSessionEnrollment.findMany({
      where: { studentId, planItems: { some: {} } },
      orderBy: { session: { startTime: "desc" } },
      take: 8,
      select: {
        id: true,
        session: { select: { title: true, startTime: true, tutor: { select: { name: true } } } },
        planItems: { orderBy: { order: "asc" }, select: { id: true, kind: true, title: true, plannedMinutes: true, status: true } },
      },
    }),
  ]);

  if (!student) {
    notFound();
  }

  // Calculate statistics
  const totalSessions = sessions.length;
  const attendanceRate =
    attendance.length > 0
      ? (attendance.filter((a) => a.status === "PRESENT").length / attendance.length) * 100
      : 0;

  const avgProgress =
    enrollments.length > 0
      ? enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length
      : 0;

  const pendingHomework = homeworkAssignments.filter(
    (h) => h.status === "NOT_STARTED" || h.status === "IN_PROGRESS"
  ).length;

  const completedHomework = homeworkAssignments.filter((h) => h.status === "GRADED").length;

  const now = new Date();
  const [timeZone, mastery] = await Promise.all([centreTimezone(user.centerId), centreMasteryRules(user.centerId)]);
  const cards = levelCards(await withLessonsRequired(placements), student.dateOfBirth, now);
  const year = schoolYearLabel(student.dateOfBirth, student.foundationYear, zonedParts(now, timeZone).year);
  const age = student.dateOfBirth ? Math.floor(chronoAge(student.dateOfBirth, now)) : null;

  return (
    <PageBody>
      <RecordHeader
        name={student.name}
        eyebrow="Student"
        meta={[year, age !== null ? `age ${age}` : null, student.email, `joined ${formatInZone(student.createdAt, timeZone, "date")}`].filter(Boolean).join(" · ")}
        chips={cards.length > 0 ? cards.map((c) => <SubjectChip key={c.subject} subject={`${c.subject} ${c.level}`} />) : undefined}
        actions={
          <>
            <GiveStar studentId={student.id} studentName={student.name.split(" ")[0] || student.name} />
            <Link href={`/dashboard/tutor/students/${student.id}/assessment`} className={secondaryButton}>
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Tuition Assessment
            </Link>
            {teachesThem && (
              <Link href={`/dashboard/tutor/students/${student.id}/checks`} className={secondaryButton}>
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                Checks
              </Link>
            )}
            {user.role === "TEACHER" && teachesThem && (
              <Link href={`/dashboard/tutor/homework/new?student=${student.id}`} className={secondaryButton}>
                <NotebookPen className="h-4 w-4" aria-hidden="true" />
                Set homework
              </Link>
            )}
          </>
        }
      />
      <StudentProfileClient
        student={student}
        academicProfile={academicProfile}
        gamificationProfile={gamificationProfile && { ...gamificationProfile, badges: badgeAwards.map(toBadgeView) }}
        enrollments={enrollments}
        assessments={assessments}
        goals={goals}
        awards={awards}
        notes={notes}
        viewer={{ id: user.id, role: user.role }}
        sessions={sessions}
        homeworkAssignments={homeworkAssignments}
        attendance={attendance}
        traits={traits}
        levels={cards}
        stars={stars}
        plans={plans}
        timeZone={timeZone}
        stats={{
          totalSessions,
          attendanceRate,
          avgProgress,
          pendingHomework,
          completedHomework,
        }}
      />
      {teachesThem && (
      <FormSection as="section" id="advance-or-repeat" title="Advance or repeat for this student" description="When the wrap-up suggests moving on">
        <MasteryRulesForm
          scope="student"
          studentId={student.id}
          initial={readOverride(academicProfile?.masteryRules ?? null)}
          band={studentBand(mastery.org, mastery.rules)}
          standard={mastery.rules}
        />
      </FormSection>
      )}
    </PageBody>
  );
}
