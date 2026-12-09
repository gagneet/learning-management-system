// @featuretrace:parent-sessions — Parent Sessions page: the selected child's upcoming sessions (with "Absent or late?") and the past four weeks.
// Layer: frontend
// Data flow: auth (PARENT) → children → selectedChild(al_child cookie) → that child's enrolments (+ their attendance) → lib/parent-sessions → ParentSessionsView (centre-scoped)
// Related: lib/parent-sessions.ts
//          lib/parent-child.ts
//          app/dashboard/parent/sessions/ParentSessionsView.tsx
// Tests: tests/api/parent-sessions.test.ts
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { CHILD_COOKIE, selectedChild } from "@/lib/parent-child";
import { PAST_WEEKS, groupByDay, sessionRows, type SessionInput } from "@/lib/parent-sessions";
import { PageBody } from "@/components/templates/PageBody";
import { ParentSessionsView } from "./ParentSessionsView";

const UPCOMING_MAX = 30;
const first = (name: string) => name.split(" ")[0] || name;

export default async function ParentSessionsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "PARENT") redirect("/dashboard");

  const [children, jar, tz] = await Promise.all([
    prisma.user.findMany({ where: { parentId: user.id, role: "STUDENT" }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    cookies(),
    centreTimezone(user.centerId),
  ]);
  const child = selectedChild(children, jar.get(CHILD_COOKIE)?.value);

  if (!child) {
    return (
      <PageBody audience="student">
        <h1 className="text-[30px] font-semibold tracking-[-0.02em] text-ink dark:text-white">Sessions</h1>
        <p className="text-ink-2 dark:text-gray-300">No children are linked to your account.</p>
      </PageBody>
    );
  }

  const now = new Date();
  const since = new Date(now.getTime() - PAST_WEEKS * 7 * 86_400_000);
  // Only the selected child (checked against this parent's children above) and only their own attendance.
  const select = {
    session: {
      select: {
        id: true,
        title: true,
        startTime: true,
        endTime: true,
        status: true,
        sessionMode: true,
        meetingLink: true,
        tutor: { select: { name: true } },
        attendanceRecords: { where: { studentId: child.id }, select: { status: true, parentNotice: true, lateMinutes: true } },
      },
    },
  } satisfies Prisma.StudentSessionEnrollmentSelect;

  const [upcoming, past] = await Promise.all([
    prisma.studentSessionEnrollment.findMany({
      // R2-10: a session still running is listed here as "Happening now", not under the past weeks.
      where: { studentId: child.id, session: { OR: [{ startTime: { gt: now } }, { startTime: { lte: now }, endTime: { gt: now } }] } },
      select,
      orderBy: { session: { startTime: "asc" } },
      take: UPCOMING_MAX,
    }),
    prisma.studentSessionEnrollment.findMany({
      where: { studentId: child.id, session: { startTime: { gte: since, lte: now }, OR: [{ endTime: null }, { endTime: { lte: now } }] } },
      select,
      orderBy: { session: { startTime: "desc" } },
    }),
  ]);

  const toInput = (e: (typeof upcoming)[number]): SessionInput => ({
    id: e.session.id,
    title: e.session.title,
    startTime: e.session.startTime,
    endTime: e.session.endTime,
    status: e.session.status,
    sessionMode: e.session.sessionMode,
    tutorName: e.session.tutor.name,
    attendance: e.session.attendanceRecords[0]?.status ?? null,
    parentNotice: e.session.attendanceRecords[0]?.parentNotice ?? null,
    lateMinutes: e.session.attendanceRecords[0]?.lateMinutes ?? null,
    meetingLink: e.session.meetingLink,
  });

  return (
    <ParentSessionsView
      v={{
        child: { id: child.id, first: first(child.name) },
        upcoming: groupByDay(sessionRows(upcoming.map(toInput), now, tz), now, tz),
        past: groupByDay(sessionRows(past.map(toInput), now, tz), now, tz),
      }}
    />
  );
}
