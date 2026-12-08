// @featuretrace:attendance-marking — Attendance for one of the tutor's sessions (template F).
// Layer: frontend
// Data flow: sessionId → Session (own sessions only) + enrolments + existing records → AttendanceMarkingClient
// Related: app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx
//          lib/attendance-marking.ts
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AttendanceMarkingClient } from "./AttendanceMarkingClient";
import PageCrumb from "@/components/navigation/PageCrumb";
import { FormPage } from "@/components/templates";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";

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

  if (user.role !== "TEACHER") {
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
  if (sessionData.tutorId !== user.id) {
    redirect("/dashboard");
  }

  // Centre time: the server runs in UTC, so an unzoned format showed a 4:25 pm session as 5:25 am.
  const when = formatInZone(sessionData.startTime, await centreTimezone(sessionData.centreId), "dayDateTime");
  return (
    <>
      <PageCrumb href={`/dashboard/tutor/sessions/${sessionId}`} label={sessionData.title} />
      <FormPage eyebrow="Attendance" title={sessionData.title} description={`${when} · ${sessionData.tutor.name} · ${sessionData.studentEnrollments.length} students`}>
        <AttendanceMarkingClient sessionData={sessionData} />
      </FormPage>
    </>
  );
}
