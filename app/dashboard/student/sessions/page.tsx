// @featuretrace:student-pages — /dashboard/student/sessions: the student's own upcoming (by day) and past sessions.
// Layer: frontend
// Data flow: auth() → studentContext (tier, zone) → prisma.session (own enrolments, centre-scoped) → lib/student-pages → SessionsView
// Related: components/student-pages/SessionsView.tsx
//          lib/student-pages.ts
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studentContext } from "@/lib/student-context";
import { JOIN_LEAD_MINUTES, joinOpen, placeOf, sessionDays } from "@/lib/student-pages";
import { relativeDay, timeText } from "@/lib/student-home";
import SessionsView, { type PastRow, type UpcomingRow } from "@/components/student-pages/SessionsView";

const ATTENDANCE: Record<string, PastRow["attendance"]> = { PRESENT: "Present", LATE: "Late", ABSENT: "Absent", EXCUSED: "Excused" };

function select(studentId: string) {
  return {
    id: true, title: true, description: true, status: true, startTime: true, endTime: true, duration: true,
    sessionMode: true, physicalLocation: true, meetingLink: true,
    tutor: { select: { name: true } },
    studentEnrollments: {
      where: { studentId },
      select: { planItems: { where: { ageLessonId: { not: null } }, take: 1, select: { ageLesson: { select: { title: true } } } } },
    },
    attendanceRecords: { where: { studentId }, select: { status: true } },
  } satisfies Prisma.SessionSelect;
}

export default async function StudentSessionsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const now = new Date();
  const ctx = await studentContext(user, now);
  const mine = { centreId: user.centerId ?? undefined, studentEnrollments: { some: { studentId: user.id } } } satisfies Prisma.SessionWhereInput;
  const [upcoming, past] = await Promise.all([
    // A live session stays under Upcoming (with its Join button) after its start time.
    prisma.session.findMany({
      where: { ...mine, status: { not: "CANCELLED" }, OR: [{ startTime: { gte: now } }, { status: "LIVE" }] },
      select: select(user.id),
      orderBy: { startTime: "asc" },
    }),
    prisma.session.findMany({
      where: { ...mine, startTime: { lt: now }, status: { not: "LIVE" } },
      select: select(user.id),
      orderBy: { startTime: "desc" },
      take: 20,
    }),
  ]);

  const subtitle = (s: (typeof upcoming)[number]) => s.studentEnrollments[0]?.planItems[0]?.ageLesson?.title ?? s.description ?? "Tutoring session";

  const upcomingRows: (UpcomingRow & { startTime: Date })[] = upcoming.map((s) => {
    const live = s.status === "LIVE";
    const online = s.sessionMode !== "PHYSICAL";
    const open = joinOpen(s, now);
    const join = !open
      ? null
      : online
        ? { href: `/dashboard/tutor/sessions/${s.id}/video`, external: false, label: live ? "Join live video" : "Join video" }
        : s.meetingLink
          ? { href: s.meetingLink, external: true, label: live ? "Join now" : "Join session" }
          : null;
    return {
      id: s.id,
      startTime: s.startTime,
      title: s.title,
      subtitle: subtitle(s),
      tutorName: s.tutor.name ?? "Your tutor",
      timeText: timeText(s.startTime, ctx.tz),
      minutes: s.endTime ? Math.round((s.endTime.getTime() - s.startTime.getTime()) / 60_000) : s.duration,
      place: placeOf(s.sessionMode),
      location: s.physicalLocation,
      live,
      join,
      joinOpensText: !open && online ? `Join opens at ${timeText(new Date(s.startTime.getTime() - JOIN_LEAD_MINUTES * 60_000), ctx.tz)}` : null,
    };
  });

  const pastRows: PastRow[] = past.map((s) => ({
    id: s.id,
    title: s.title,
    subtitle: subtitle(s),
    tutorName: s.tutor.name ?? "Your tutor",
    whenText: `${relativeDay(s.startTime, now, ctx.tz)} · ${timeText(s.startTime, ctx.tz)}`.replace(/^./, (c) => c.toUpperCase()),
    attendance: s.status === "CANCELLED" ? "Cancelled" : (ATTENDANCE[s.attendanceRecords[0]?.status ?? ""] ?? "Not marked"),
  }));

  return <SessionsView audience={ctx.audience} upcoming={sessionDays(upcomingRows, now, ctx.tz)} past={pastRows} />;
}
