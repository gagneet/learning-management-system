// @featuretrace:parent-session — WF-14: /dashboard/parent/sessions/[id]. One session, for each of this parent's children in it:
// attendance, the work and what happens next, the tutor's shared notes (EXTERNAL only), the released report; absence and questions.
// Layer: frontend
// Data flow: auth() (PARENT) → Session with only this parent's children's enrolments, attendance, EXTERNAL notes, report
//            → parentPhase / childDetail (lib/parent-session.ts) → ParentSessionDetail (centre-scoped by the children)
// Related: lib/parent-session.ts
//          components/parent/ParentSessionDetail.tsx
//          app/dashboard/parent/sessions/ParentSessionsView.tsx (rows link here)
// Tests: tests/api/parent-session-page.test.ts
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { whenLabel } from "@/lib/parent-overview";
import { placeLabel } from "@/lib/parent-sessions";
import { childDetail, parentPhase } from "@/lib/parent-session";
import { readReportBody } from "@/lib/tutoring/session-report";
import PageCrumb from "@/components/navigation/PageCrumb";
import ParentSessionDetail from "@/components/parent/ParentSessionDetail";
import { canJoinOnline } from "@/lib/absences";

export default async function ParentSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "PARENT") redirect("/dashboard");
  const { id } = await params;

  // Only a session one of this parent's children is booked into; only their children's rows. Anything else: not found.
  const mine = { student: { parentId: user.id } };
  const s = await prisma.session.findFirst({
    where: { id, studentEnrollments: { some: mine } },
    select: {
      id: true, title: true, status: true, startTime: true, endTime: true, duration: true, sessionMode: true, meetingLink: true, centreId: true,
      tutor: { select: { name: true } },
      attendanceRecords: { where: mine, select: { studentId: true, status: true, notes: true, markedById: true, parentNotice: true, lateMinutes: true } },
      studentEnrollments: {
        where: mine,
        orderBy: { student: { name: "asc" } },
        select: {
          id: true,
          studentId: true,
          student: { select: { name: true } },
          planItems: { orderBy: { order: "asc" }, select: { title: true, status: true, ageLessonId: true } },
          outcomes: { select: { ageLessonId: true, outcome: true } },
          // Parents only ever see notes the tutor shared with them.
          tutorNotes: { where: { visibility: "EXTERNAL" }, orderBy: { createdAt: "desc" }, select: { content: true, createdAt: true, tutor: { select: { name: true } } } },
          report: { select: { id: true, status: true, body: true, familyNote: true } },
        },
      },
    },
  });
  if (!s) notFound();

  const now = new Date();
  const tz = await centreTimezone(s.centreId);
  const phase = parentPhase(s, now);
  const children = s.studentEnrollments.map((e) =>
    childDetail(
      {
        enrollmentId: e.id,
        studentId: e.studentId,
        name: e.student.name,
        attendance: s.attendanceRecords.find((a) => a.studentId === e.studentId) ?? null,
        planItems: e.planItems,
        outcomes: e.outcomes,
        notes: e.tutorNotes.map((n) => ({ content: n.content, createdAt: n.createdAt, tutorName: n.tutor.name })),
        // Held for review until released (WF-3f): only a released report reaches the family.
        report: e.report?.status === "RELEASED" ? { id: e.report.id, body: readReportBody(e.report.body), familyNote: e.report.familyNote } : null,
      },
      phase,
      tz,
      user.id,
    ),
  );

  return (
    <>
      <PageCrumb label={s.title} />
      <ParentSessionDetail
        session={{ id: s.id, title: s.title, when: whenLabel(s.startTime, tz), place: placeLabel(s.sessionMode), tutor: s.tutor.name ?? "Your tutor", phase, online: canJoinOnline(s) }}
        rows={children}
      />
    </>
  );
}
