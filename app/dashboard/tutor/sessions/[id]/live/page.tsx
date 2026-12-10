// @featuretrace:tutoring-console — Live tutor console: loads every enrolled student's state; ?focus= opens one student.
// @featuretrace:lesson-plans — LP-2: the focused student's level lessons that have a plan get a "Plan" button (side panel).
// Layer: frontend
// Data flow: auth() → canRunConsole → Session + enrolments + plans + help + ActivityLog + open video joins + register
//            → studentState/sortByNeed/studentLocation/waitMinutes/hasArrived/suggestPresent/currentPresence → TutorConsole (centre-scoped)
// Related: lib/tutoring/console.ts
//          components/tutoring/TutorConsole.tsx
//          components/tutoring/ConsoleParts.tsx
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import TutorConsole, { type ConsoleFocus, type ConsoleTile } from "@/components/tutoring/TutorConsole";
import { sessionTimesLabel } from "@/components/tutoring/ConsoleParts";
import { OPEN_HELP_STATUSES } from "@/lib/help-requests";
import {
  arrivedAfterAbsent,
  canRunConsole,
  currentPresence,
  hasArrived,
  minutesSince,
  sortByNeed,
  studentLocation,
  studentState,
  suggestPresent,
  waitMinutes,
} from "@/lib/tutoring/console";
import type { AttendanceStatus } from "@prisma/client";
import { currentPlanItem } from "@/lib/tutoring/workspace";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { saysFinished } from "@/lib/tutoring/plan";
import { centreHasAssessor } from "@/lib/marking/ownership-db";
import PageCrumb from "@/components/navigation/PageCrumb";
import { closeSettingsFor } from "@/lib/tutoring/close-settings";
import { noticeLabel } from "@/lib/absences";
import { reopenCheck, sessionReopenTargets, type ReopenCheck } from "@/lib/tutoring/session-end";
import { lessonPlanOf } from "@/lib/curriculum/lesson-plan";
import { PLAN_LESSON_SELECT } from "@/lib/curriculum/lesson-plan-db";

/** WF-3c: what the console may offer; the route re-checks. */
const reopenView = (c: ReopenCheck): { until: string | null } | null => (c.ok ? { until: c.until?.toISOString() ?? null } : null);


const REGISTER_WORD: Record<AttendanceStatus, string> = { PENDING: "Not marked", PRESENT: "Present", LATE: "Late", ABSENT: "Absent", EXCUSED: "Excused", CANCELLED: "Cancelled" };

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
      endTime: true,
      sessionMode: true,
      physicalLocation: true,
      meetingLink: true,
      videoRoomId: true,
      tutorId: true,
      centreId: true,
      attendanceRecords: { select: { studentId: true, status: true, markedAt: true, location: true, parentNotice: true, lateMinutes: true } },
      studentEnrollments: {
        select: {
          id: true,
          activeMs: true,
          lastActiveAt: true,
          endedAt: true,
          wrapUpAt: true,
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
              completedAt: true,
              ageLesson: { select: { title: true } },
            },
            orderBy: { order: "asc" },
          },
          helpRequests: {
            where: { status: { in: [...OPEN_HELP_STATUSES] } },
            select: { id: true, status: true, priority: true, message: true, createdAt: true },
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
  const [visits, workRecord, paper, inCall, timeZone, reopenMinutes, studentFinished, assessorMarks, focusLessons] = await Promise.all([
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
          select: { id: true, mimeType: true, createdAt: true, score: true, maxScore: true, feedback: true, planItemId: true, planItem: { select: { title: true } } },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    // Hybrid sessions: a student with an open video-call join is online (studentLocation).
    s.sessionMode === "HYBRID"
      ? prisma.videoParticipant.findMany({ where: { sessionId: s.id, leftAt: null }, select: { userId: true } })
      : Promise.resolve([]),
    centreTimezone(s.centreId),
    // WF-3c: the tutor has the centre's reopen window; a leader has no time limit.
    user.role === "TEACHER" ? closeSettingsFor(s.centreId).then((c) => c.reopenMinutes) : Promise.resolve(null),
    // WF-7: plan items the student (not the tutor) marked done, for "Says finished".
    focusId
      ? prisma.activityLog.findMany({
          where: { enrollmentId: focusId, activityType: "PLAN_ACTIVITY_COMPLETED", details: { path: ["by"], equals: "STUDENT" } },
          select: { activityId: true },
        })
      : Promise.resolve([]),
    centreHasAssessor(s.centreId),
    // LP-2: the level lessons in the focused student's plan, for "Plan".
    focusId
      ? prisma.sessionPlanItem.findMany({
          where: { enrollmentId: focusId, centreId: s.centreId, ageLessonId: { not: null } },
          select: { ageLesson: { select: PLAN_LESSON_SELECT } },
          orderBy: { order: "asc" },
          distinct: ["ageLessonId"],
        })
      : Promise.resolve([]),
  ]);
  const lessonPlans = focusLessons.flatMap(({ ageLesson: l }) => (l && lessonPlanOf(l) ? [{ lessonId: l.id, title: l.title }] : []));
  const finishedByStudent = new Set(studentFinished.map((a) => a.activityId));
  const photographed = new Set(paper.map((p) => p.planItemId));
  const inVideoCall = new Set(inCall.map((v) => v.userId));
  const lastVisit = new Map(visits.map((v) => [v.enrollmentId, v.timestamp]));

  const registerOf = new Map(s.attendanceRecords.map((a) => [a.studentId, a]));
  const now = new Date();
  const tiles = sortByNeed(
    s.studentEnrollments.map((e) => {
      const current = currentPlanItem(e.planItems);
      const help = e.helpRequests[0] ?? null;
      const register = registerOf.get(e.student.id) ?? null;
      const inCallNow = inVideoCall.has(e.student.id);
      // Latest sign of the student in this session: heartbeat, or a plan item started or finished.
      const lastActivityAt = [e.lastActiveAt, ...e.planItems.flatMap((i) => [i.startedAt, i.completedAt])].reduce<Date | null>(
        (latest, d) => (d && (!latest || d > latest) ? d : latest),
        null,
      );
      const { state, reason } = studentState(
        {
          sessionStart: s.startTime,
          current,
          lastActiveAt: e.lastActiveAt,
          openHelp: help,
          sessionStatus: s.status,
          endedAt: e.endedAt,
          arrived: hasArrived(register, lastActivityAt, inCallNow),
        },
        now,
      );
      const lastVisitAt = lastVisit.get(e.id) ?? null;
      const planned = e.planItems.filter((i) => i.status !== "SKIPPED");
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
        help: help && { id: help.id, status: help.status, priority: help.priority, message: help.message },
        location: studentLocation(s.sessionMode, inCallNow, register?.location),
        waitMinutes: waitMinutes(
          {
            state,
            helpCreatedAt: help?.createdAt ?? null,
            lastActiveAt: e.lastActiveAt,
            startedAt: current?.startedAt ?? null,
            dueAt: current && new Date(s.startTime.getTime() + current.startMinute * 60_000),
          },
          now,
        ),
        planDone: planned.filter((i) => i.status === "DONE").length,
        planTotal: planned.length,
        register: register && register.status !== "PENDING" ? REGISTER_WORD[register.status] : null,
        arrived: arrivedAfterAbsent(register, lastActivityAt),
        presence: currentPresence(register, s.sessionMode),
        notice: noticeLabel(register),
        suggestPresent: s.status === "LIVE" && suggestPresent(register, lastActivityAt),
        lastVisitAt,
        helpPriority: help?.priority ?? null,
        endedAt: e.endedAt?.toISOString() ?? null,
        reopen: s.status === "LIVE" ? reopenView(reopenCheck(e.endedAt, e.wrapUpAt, reopenMinutes, now)) : null,
      };
    }),
  );

  const targets = sessionReopenTargets(s.studentEnrollments);
  const sessionReopen =
    s.status === "COMPLETED" ? reopenView(reopenCheck(targets.latest, targets.ids.length ? null : targets.latest, reopenMinutes, now)) : null;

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
            saysFinished: saysFinished(i, { hasPhoto: photographed.has(i.id), byStudent: finishedByStudent.has(i.id) }),
          })),
        },
        lessonPlans,
        workRecord: workRecord.map((w) => ({ id: w.id, type: w.activityType, at: w.timestamp.toISOString() })),
        paper: paper.map((p) => ({
          id: p.id,
          mimeType: p.mimeType,
          createdAt: p.createdAt.toISOString(),
          itemTitle: p.planItem?.title ?? null,
          score: p.score,
          maxScore: p.maxScore,
          feedback: p.feedback,
          assessorMarks,
        })),
      }
    : null;

  return (
    <>
      <PageCrumb href={`/dashboard/tutor/sessions/${s.id}`} label={s.title} />
      <main id="main-content" className="flex-1 bg-paper dark:bg-gray-900">
        <TutorConsole
          session={{
            id: s.id,
            title: s.title,
            status: s.status,
            mode: s.sessionMode,
            timesLabel: sessionTimesLabel(s, timeZone),
            timeZone,
            liveMinutes: s.status === "LIVE" ? Math.max(0, minutesSince(s.startTime, now) ?? 0) : null,
            videoHref: s.videoRoomId ? `/dashboard/tutor/sessions/${s.id}/video` : s.meetingLink,
            reopen: sessionReopen,
          }}
          tiles={tiles.map(({ lastVisitAt: _v, helpPriority: _p, ...t }): ConsoleTile => t)}
          focusId={focusId}
          focus={focus}
        />
      </main>
    </>
  );
}
