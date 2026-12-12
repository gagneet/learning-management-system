// @featuretrace:homework-assign — AUD-ui-1: Assign homework (template F): the tutor's students, their groups this fortnight, the exercises the centre may use.
// Layer: frontend
// Data flow: auth → tutorStudentWhere + Session (own, ±7 days) + usableExerciseWhere (active) → AssignHomeworkForm (centre-scoped)
// Related: app/dashboard/tutor/homework/new/AssignHomeworkForm.tsx, app/api/v1/homework/route.ts, lib/homework.ts
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { dayKeyInZone } from "@/lib/academic/timezone";
import { tutorStudentWhere } from "@/lib/tutor-students";
import { EXERCISE_OWNER_SELECT, exerciseLessonTitle, usableExerciseWhere } from "@/lib/exercises";
import { FormPage } from "@/components/templates";
import AssignHomeworkForm from "./AssignHomeworkForm";

const WEEK = 7 * 86_400_000;

export default async function AssignHomeworkPage({ searchParams }: { searchParams: Promise<{ student?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER" || !user.centerId) redirect("/dashboard");
  const centreId = user.centerId;

  const { student } = await searchParams;
  const now = new Date();
  const tz = await centreTimezone(centreId);
  const [students, sessions, exercises] = await Promise.all([
    prisma.user.findMany({
      where: { AND: [tutorStudentWhere(user.id, centreId), { deactivatedAt: null }] },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.session.findMany({
      where: { tutorId: user.id, centreId, status: { not: "CANCELLED" }, startTime: { gte: new Date(now.getTime() - WEEK), lte: new Date(now.getTime() + WEEK) } },
      select: { id: true, title: true, startTime: true, studentEnrollments: { select: { studentId: true } } },
      orderBy: { startTime: "asc" },
    }),
    // ponytail: every usable exercise in one list with a filter box; page it on the server if a centre passes a few thousand.
    prisma.exercise.findMany({
      where: { isActive: true, AND: [usableExerciseWhere(centreId)] },
      select: { id: true, title: true, ...EXERCISE_OWNER_SELECT },
      orderBy: { title: "asc" },
      take: 2000,
    }),
  ]);

  const today = dayKeyInZone(now, tz);
  const mine = new Set(students.map((s) => s.id));
  return (
    <FormPage
      eyebrow="Homework"
      title="Assign homework"
      description="Pick students, one or more exercises in the order they should do them, and a due day. Each student is told once and sees it on their Home and Homework pages."
    >
      <AssignHomeworkForm
        students={students.map((s) => ({ id: s.id, name: s.name ?? "Student" }))}
        groups={sessions
          .map((s) => ({ id: s.id, label: `${s.title} · ${formatInZone(s.startTime, tz, "dayDateTime")}`, studentIds: s.studentEnrollments.map((e) => e.studentId).filter((id) => mine.has(id)) }))
          .filter((g) => g.studentIds.length > 0)}
        exercises={exercises.map((e) => ({ id: e.id, title: e.title, lesson: exerciseLessonTitle(e) }))}
        todayKey={today}
        defaultDue={dayKeyInZone(new Date(now.getTime() + WEEK), tz)}
        initialStudentIds={student && mine.has(student) ? [student] : []}
      />
    </FormPage>
  );
}
