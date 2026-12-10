// @featuretrace:tutoring-plan — Tutor planner: students with their levels, a live preview of each plan, and the level-lesson library.
// @featuretrace:booking-conflicts — The planner gets each student's sessions for the next 12 weeks, so the picker can mark who is busy.
// Layer: frontend
// Data flow: auth() → prisma (centre students + ACTIVE placements, their current level lessons + exercises, centre settings, each student's sessions
//            for the next 12 weeks) → SessionPlannerClient → PlanSessionForm (centre-scoped)
// Related: app/dashboard/tutor/planner/SessionPlannerClient.tsx
//          components/tutoring/PlanSessionForm.tsx
//          lib/tutoring/session-views.ts
//          app/api/academic/sessions/manage/route.ts
//          lib/tutoring/booking-conflicts.ts
// Tests: tests/api/booking-conflicts.test.ts
// @featuretrace:lesson-plans — LP-2: a library lesson with a plan (the resolved lesson's, centre copy first) offers "Plan".
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { resolveLessons, visibleCurriculum } from "@/lib/academic/curriculum";
import { lessonPlanOf } from "@/lib/curriculum/lesson-plan";
import { readTutoringSettings } from "@/lib/tutoring/capacity";
import { levelLabel } from "@/lib/tutoring/levels";
import { sessionEnd } from "@/lib/tutoring/my-day";

const DAY_MS = 24 * 60 * 60_000;
/** How far ahead the picker knows a student's other sessions. */
const BUSY_WINDOW_DAYS = 84;
import SessionPlannerClient from "./SessionPlannerClient";

export default async function SessionPlannerPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER" || !user.centerId) redirect("/dashboard");
  const centreId = user.centerId;

  const now = new Date();
  const [timezone, students, centre, bookings] = await Promise.all([
    centreTimezone(centreId),
    prisma.user.findMany({
      where: { role: "STUDENT", centerId: centreId, deactivatedAt: null },
      select: {
        id: true,
        name: true,
        studentAgeAssessments: {
          where: { status: "ACTIVE" },
          select: {
            subject: true,
            currentAgeId: true,
            currentLessonNumber: true,
            currentAge: { select: { displayLabel: true, australianYear: true } },
          },
          orderBy: { updatedAt: "desc" },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } }),
    // WF-10: every student's sessions from yesterday to 12 weeks ahead (not Cancelled).
    prisma.studentSessionEnrollment.findMany({
      where: {
        centreId,
        session: {
          centreId,
          status: { not: "CANCELLED" },
          startTime: { gte: new Date(now.getTime() - DAY_MS), lt: new Date(now.getTime() + BUSY_WINDOW_DAYS * DAY_MS) },
        },
      },
      select: { studentId: true, session: { select: { title: true, startTime: true, endTime: true, duration: true } } },
    }),
  ]);
  const busyOf = (studentId: string) =>
    bookings
      .filter((b) => b.studentId === studentId)
      .map((b) => ({ title: b.session.title, start: b.session.startTime.toISOString(), end: sessionEnd(b.session).toISOString() }));
  const settings = readTutoringSettings(centre?.settings ?? null);

  // The library: each placement's current level lesson (centre rows supersede platform rows), with its exercises.
  const placements = students.flatMap((s) => s.studentAgeAssessments);
  const keys = [...new Map(placements.map((p) => [`${p.currentAgeId}|${p.subject}|${p.currentLessonNumber}`, p])).values()];
  const lessons = keys.length
    ? resolveLessons(
        await prisma.ageAssessmentLesson.findMany({
          where: {
            isActive: true,
            AND: [
              visibleCurriculum(centreId),
              { OR: keys.map((p) => ({ assessmentAgeId: p.currentAgeId, subject: p.subject, lessonNumber: p.currentLessonNumber })) },
            ],
          },
          select: {
            id: true,
            assessmentAgeId: true,
            subject: true,
            lessonNumber: true,
            centreId: true,
            title: true,
            estimatedMinutes: true,
            contentData: true,
            skillStep: { select: { code: true, isActive: true } },
            exercises: { where: { isActive: true }, orderBy: { sequenceOrder: "asc" }, select: { id: true, title: true, exerciseType: true } },
          },
        }),
      )
    : [];
  const lessonFor = (p: (typeof placements)[number]) =>
    lessons.find((l) => l.assessmentAgeId === p.currentAgeId && l.subject === p.subject && l.lessonNumber === p.currentLessonNumber) ?? null;

  return (
    <SessionPlannerClient
      students={students.map((s) => ({
        id: s.id,
        name: s.name ?? "Unnamed student",
        busy: busyOf(s.id),
        placements: s.studentAgeAssessments.map((p) => {
          const l = lessonFor(p);
          return {
            subject: p.subject,
            level: levelLabel(p.currentAge, "STAFF"),
            lesson: l && {
              id: l.id,
              title: l.title,
              lessonNumber: l.lessonNumber,
              estimatedMinutes: l.estimatedMinutes,
              hasPlan: lessonPlanOf(l) !== null,
              exercises: l.exercises.map((x) => ({ id: x.id, title: x.title, type: x.exerciseType })),
            },
          };
        }),
      }))}
      settings={settings}
      timezone={timezone}
    />
  );
}
