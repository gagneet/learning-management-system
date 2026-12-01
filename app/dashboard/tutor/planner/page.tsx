// @featuretrace:tutoring-plan — Tutor planner: month calendar plus the "plan a session" form with each student's level.
// Layer: frontend
// Data flow: auth() → prisma (own sessions this month, centre students + placements, centre settings) → SessionPlannerClient (centre-scoped)
// Related: app/dashboard/tutor/planner/SessionPlannerClient.tsx
//          components/tutoring/PlanSessionForm.tsx
//          app/api/academic/sessions/manage/route.ts
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone, zonedParts, zonedTimeToUtc } from "@/lib/academic/route-helpers";
import { readTutoringSettings } from "@/lib/tutoring/capacity";
import { levelLabel } from "@/lib/tutoring/levels";
import SessionPlannerClient from "./SessionPlannerClient";

export default async function SessionPlannerPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER" || !user.centerId) redirect("/dashboard");
  const centreId = user.centerId;

  // ?month=YYYY-MM in the centre's timezone (defaults to this month there)
  const timezone = await centreTimezone(centreId);
  const now = zonedParts(new Date(), timezone);
  const match = /^(\d{4})-(\d{2})$/.exec((await searchParams).month ?? "");
  const year = match ? Number(match[1]) : now.year;
  const month = match && Number(match[2]) >= 1 && Number(match[2]) <= 12 ? Number(match[2]) - 1 : now.month;
  const from = zonedTimeToUtc(year, month, 1, 0, 0, timezone);
  const to = zonedTimeToUtc(year, month + 1, 1, 0, 0, timezone);

  const [sessions, students, centre] = await Promise.all([
    prisma.session.findMany({
      where: { tutorId: user.id, centreId, startTime: { gte: from, lt: to } },
      select: { id: true, title: true, status: true, startTime: true, duration: true, _count: { select: { studentEnrollments: true } } },
      orderBy: { startTime: "asc" },
    }),
    prisma.user.findMany({
      where: { role: "STUDENT", centerId: centreId },
      select: {
        id: true,
        name: true,
        studentAgeAssessments: {
          where: { status: "ACTIVE" },
          select: { subject: true, currentAge: { select: { displayLabel: true, australianYear: true } } },
          orderBy: { updatedAt: "desc" },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } }),
  ]);
  const settings = readTutoringSettings(centre?.settings ?? null);

  return (
    <SessionPlannerClient
      user={{ name: user.name ?? "", email: user.email ?? "", role: user.role }}
      initialDate={from.toISOString()}
      sessions={sessions.map((s) => ({
        id: s.id,
        title: s.title,
        status: s.status,
        startTime: s.startTime,
        duration: s.duration ?? settings.lessonMinutes,
        studentCount: s._count.studentEnrollments,
      }))}
      students={students.map((s) => ({
        id: s.id,
        name: s.name ?? "Unnamed student",
        placements: s.studentAgeAssessments.map((p) => ({ subject: p.subject, level: levelLabel(p.currentAge, "STAFF") })),
      }))}
      settings={settings}
      timezone={timezone}
    />
  );
}
