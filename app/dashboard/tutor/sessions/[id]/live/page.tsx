// @featuretrace:tutoring-console — Live tutor console: loads every enrolled student's state; ?focus= opens one student.
// Layer: frontend
// Data flow: auth() → canRunConsole → Session + enrolments + plans + help + ActivityLog → studentState/sortByNeed → TutorConsole (centre-scoped)
// Related: lib/tutoring/console.ts
//          components/tutoring/TutorConsole.tsx
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Header from "@/components/Header";
import TutorConsole, { type ConsoleFocus, type ConsoleTile } from "@/components/tutoring/TutorConsole";
import { canRunConsole, minutesSince, sortByNeed, studentState } from "@/lib/tutoring/console";
import { currentPlanItem } from "@/lib/tutoring/workspace";

const OPEN_HELP = ["PENDING", "ACKNOWLEDGED", "IN_PROGRESS"] as const;

export default async function TutorConsolePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ focus?: string }>;
}) {
  const auth_ = await auth();
  if (!auth_) redirect("/login");
  const { user } = auth_;
  const { id } = await params;
  const { focus: focusParam } = await searchParams;

  const s = await prisma.session.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      status: true,
      startTime: true,
      tutorId: true,
      centreId: true,
      studentEnrollments: {
        select: {
          id: true,
          activeMs: true,
          lastActiveAt: true,
          student: { select: { id: true, name: true } },
          planItems: {
            select: {
              id: true,
              order: true,
              kind: true,
              title: true,
              startMinute: true,
              plannedMinutes: true,
              status: true,
              startedAt: true,
              ageLesson: { select: { title: true } },
            },
            orderBy: { order: "asc" },
          },
          helpRequests: {
            where: { status: { in: [...OPEN_HELP] } },
            select: { id: true, priority: true, message: true },
            orderBy: { createdAt: "asc" },
            take: 1,
          },
        },
      },
    },
  });
  if (!s || !canRunConsole(user, s)) notFound();

  const enrollmentIds = s.studentEnrollments.map((e) => e.id);
  const focusId = focusParam && enrollmentIds.includes(focusParam) ? focusParam : null;
  const [visits, workRecord, paper] = await Promise.all([
    prisma.activityLog.findMany({
      where: { enrollmentId: { in: enrollmentIds }, activityType: "TUTOR_VISIT" },
      select: { enrollmentId: true, timestamp: true },
      orderBy: { timestamp: "desc" },
      distinct: ["enrollmentId"],
    }),
    focusId
      ? prisma.activityLog.findMany({
          where: { enrollmentId: focusId },
          select: { id: true, activityType: true, timestamp: true },
          orderBy: { timestamp: "desc" },
          take: 20,
        })
      : Promise.resolve([]),
    focusId
      ? prisma.paperWork.findMany({
          where: { enrollmentId: focusId },
          select: { id: true, mimeType: true, createdAt: true, score: true, maxScore: true, feedback: true, planItem: { select: { title: true } } },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);
  const lastVisit = new Map(visits.map((v) => [v.enrollmentId, v.timestamp]));

  const now = new Date();
  const tiles = sortByNeed(
    s.studentEnrollments.map((e) => {
      const current = currentPlanItem(e.planItems);
      const help = e.helpRequests[0] ?? null;
      const { state, reason } = studentState(
        { sessionStart: s.startTime, current, lastActiveAt: e.lastActiveAt, openHelp: help },
        now,
      );
      const lastVisitAt = lastVisit.get(e.id) ?? null;
      return {
        enrollmentId: e.id,
        studentId: e.student.id,
        studentName: e.student.name ?? "Student",
        lessonTitle: e.planItems.find((i) => i.ageLesson)?.ageLesson?.title ?? null,
        state,
        reason,
        current: current && { kind: current.kind, title: current.title },
        minutesOnItem: current?.status === "IN_PROGRESS" ? minutesSince(current.startedAt, now) : null,
        activeMinutes: Math.floor(e.activeMs / 60_000),
        minutesSinceVisit: minutesSince(lastVisitAt, now),
        help,
        lastVisitAt,
        helpPriority: help?.priority ?? null,
      };
    }),
  );

  const focusEnrolment = s.studentEnrollments.find((e) => e.id === focusId);
  const focus: ConsoleFocus | null = focusEnrolment
    ? {
        plan: {
          enrollmentId: focusEnrolment.id,
          studentName: focusEnrolment.student.name ?? "Student",
          level: null,
          items: focusEnrolment.planItems.map((i) => ({
            id: i.id,
            order: i.order,
            kind: i.kind,
            title: i.title,
            startMinute: i.startMinute,
            plannedMinutes: i.plannedMinutes,
            status: i.status,
          })),
        },
        workRecord: workRecord.map((w) => ({ id: w.id, type: w.activityType, at: w.timestamp.toISOString() })),
        paper: paper.map((p) => ({
          id: p.id,
          mimeType: p.mimeType,
          createdAt: p.createdAt.toISOString(),
          itemTitle: p.planItem?.title ?? null,
          score: p.score,
          maxScore: p.maxScore,
          feedback: p.feedback,
        })),
      }
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-900">
      <Header
        user={{ name: user.name ?? "", email: user.email ?? "", role: user.role }}
        title="Tutor console"
        breadcrumbs={[
          { label: "Sessions", href: "/dashboard/tutor/sessions" },
          { label: s.title, href: `/dashboard/tutor/sessions/${s.id}` },
          { label: "Console" },
        ]}
      />
      <main id="main-content" className="container mx-auto flex-1 px-4 py-6">
        <TutorConsole
          session={{ id: s.id, title: s.title, status: s.status }}
          tiles={tiles.map(({ lastVisitAt: _v, helpPriority: _p, ...t }): ConsoleTile => t)}
          focusId={focusId}
          focus={focus}
        />
      </main>
    </div>
  );
}
