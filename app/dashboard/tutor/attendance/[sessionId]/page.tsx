// @featuretrace:attendance-marking — Attendance for one of the tutor's sessions (template F).
// Layer: frontend
// Data flow: sessionId → Session (own sessions only) + enrolments + existing records → AttendanceMarkingClient
// Related: app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx
//          lib/attendance-marking.ts
// @featuretrace:session-wrap-up — Once the session (or a student's part) has ended, this page is the wrap-up: register, outcome per lesson, note for the family.
//            Data flow: loadWrapUp(sessionId, presence pre-fill) → AttendanceMarkingClient wrapUp rows; deadline from closeSettingsFor (centre-scoped)
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AttendanceMarkingClient } from "./AttendanceMarkingClient";
import PageCrumb from "@/components/navigation/PageCrumb";
import { FormPage } from "@/components/templates";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { Banner } from "@/components/ui/Banner";
import { loadWrapUp } from "@/lib/tutoring/wrap-up-load";
import { needsWrapUp, wrapUpDeadline } from "@/lib/tutoring/wrap-up";
import { closeSettingsFor } from "@/lib/tutoring/close-settings";

interface AttendancePageProps {
  params: Promise<{
    sessionId: string;
  }>;
}

export default async function AttendanceMarkingPage({ params }: AttendancePageProps) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  // The session's tutor, or a centre leader (WF-3b: completes a wrap-up after the tutor's window closes).
  const leader = user.role === "CENTER_ADMIN" || user.role === "CENTER_SUPERVISOR";
  if (user.role !== "TEACHER" && !leader) {
    redirect("/dashboard");
  }

  const { sessionId } = await params;

  // Fetch session data with students and existing attendance
  const sessionData = await prisma.session.findUnique({
    where: { id: sessionId },
    include: {
      tutor: {
        select: {
          name: true,
        },
      },
      studentEnrollments: {
        include: {
          student: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
          course: {
            select: {
              title: true,
            },
          },
        },
      },
      attendanceRecords: {
        include: {
          student: {
            select: {
              name: true,
            },
          },
          markedBy: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  if (!sessionData) {
    notFound();
  }

  // Verify tutor owns this session
  if (leader ? sessionData.centreId !== user.centerId : sessionData.tutorId !== user.id) {
    redirect("/dashboard");
  }

  // Centre time: the server runs in UTC, so an unzoned format showed a 4:25 pm session as 5:25 am.
  const timeZone = await centreTimezone(sessionData.centreId);
  const when = formatInZone(sessionData.startTime, timeZone, "dayDateTime");
  // WF-3b: students whose part has ended get the wrap-up fields (a saved wrap-up stays editable until the deadline).
  const ended = sessionData.studentEnrollments.some((e) => e.wrapUpAt || needsWrapUp(sessionData.status, e.endedAt, null));
  const wrapUp = ended
    ? (await loadWrapUp(sessionId, sessionData.centreId, { assumePresentIfJoined: true })).filter((w) => w.wrapUpAt || needsWrapUp(sessionData.status, w.endedAt, null))
    : undefined;
  const deadline = wrapUp ? wrapUpDeadline(sessionData, (await closeSettingsFor(sessionData.centreId)).wrapUpDays) : null;
  const closed = !leader && deadline !== null && deadline < new Date();
  return (
    <>
      <PageCrumb href={`/dashboard/tutor/sessions/${sessionId}`} label={sessionData.title} />
      <FormPage eyebrow={wrapUp ? "Wrap-up" : "Attendance"} title={sessionData.title} description={`${when} · ${sessionData.tutor.name} · ${sessionData.studentEnrollments.length} students`}>
        {deadline && (
          <Banner tone={closed ? "warning" : "info"}>
            {closed
              ? "The wrap-up for this session has closed. A supervisor can still complete it."
              : `Confirm the register, what happens next for each lesson and a note for the family. Open until ${formatInZone(deadline, timeZone, "dayDateTime")}.`}
          </Banner>
        )}
        <AttendanceMarkingClient sessionData={sessionData} wrapUp={closed ? undefined : wrapUp} />
      </FormPage>
    </>
  );
}
