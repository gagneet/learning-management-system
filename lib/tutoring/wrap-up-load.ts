// @featuretrace:session-wrap-up — DB side of the wrap-up: each student's plan per lesson, attempts, register and saved outcomes, with the suggestion.
// Layer: service
// Data flow: sessionId → StudentSessionEnrollment (plan items, paper, attempts, outcomes) + AttendanceRecord → WrapUpStudent[] (centre-scoped by the caller)
// Related: lib/tutoring/wrap-up.ts
//          app/api/academic/sessions/[sessionId]/wrap-up/route.ts
//          app/dashboard/tutor/attendance/[sessionId]/page.tsx
// Tests: tests/api/session-wrap-up.test.ts
import type { AttendanceStatus, SessionOutcomeKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isAttended, lessonGroups, firstTryPercent, scorePercent, suggestOutcome, type WrapUpItem } from "@/lib/tutoring/wrap-up";

export interface WrapUpLesson {
  ageLessonId: string | null;
  title: string;
  done: number;
  total: number;
  score: number | null;
  /** WF-3e: questions right the first time, as a percentage (firstTryPercent). */
  firstTry: number | null;
  suggested: SessionOutcomeKind | null;
  saved: { outcome: SessionOutcomeKind; reason: string | null } | null;
}
export interface WrapUpStudent {
  enrollmentId: string;
  studentId: string;
  name: string;
  endedAt: Date | null;
  joinedAt: Date | null;
  wrapUpAt: Date | null;
  familyNote: string | null;
  attendance: AttendanceStatus | null;
  lessons: WrapUpLesson[];
}

/**
 * Suggestions use the register as saved, or (`assumePresentIfJoined`, the page's pre-fill) Present for a student who joined
 * but is not marked yet.
 */
export async function loadWrapUp(sessionId: string, opts: { studentIds?: string[]; assumePresentIfJoined?: boolean } = {}): Promise<WrapUpStudent[]> {
  const [enrolments, register] = await Promise.all([
    prisma.studentSessionEnrollment.findMany({
      where: { sessionId, ...(opts.studentIds && { studentId: { in: opts.studentIds } }) },
      orderBy: { student: { name: "asc" } },
      select: {
        id: true, studentId: true, endedAt: true, joinedAt: true, wrapUpAt: true, familyNote: true,
        student: { select: { name: true } },
        planItems: {
          where: { status: { not: "SKIPPED" } },
          orderBy: { order: "asc" },
          select: {
            id: true, kind: true, status: true, title: true, plannedMinutes: true, startedAt: true, completedAt: true,
            exerciseId: true, ageLessonId: true, ageLesson: { select: { title: true, lessonNumber: true } },
            paperWork: { where: { markedAt: null }, select: { id: true } },
          },
        },
        exerciseAttempts: { select: { exerciseId: true, score: true, maxScore: true, status: true, submittedAt: true, answers: true, firstTry: true } },
        outcomes: { select: { ageLessonId: true, outcome: true, reason: true } },
      },
    }),
    prisma.attendanceRecord.findMany({ where: { sessionId }, select: { studentId: true, status: true } }),
  ]);
  const marked = new Map(register.map((r) => [r.studentId, r.status]));

  return enrolments.map((e) => {
    const status = marked.get(e.studentId);
    const attendance = status && status !== "PENDING" ? status : null;
    const attended = attendance ? isAttended(attendance) : Boolean(opts.assumePresentIfJoined && e.joinedAt);
    const items: WrapUpItem[] = e.planItems.map(({ paperWork, ...i }) => ({ ...i, unmarkedPaper: paperWork.length }));
    const lessons = lessonGroups(items).map((g): WrapUpLesson => {
      const saved = e.outcomes.find((o) => o.ageLessonId === g.ageLessonId);
      return {
        ageLessonId: g.ageLessonId,
        title: g.title,
        done: g.items.filter((i) => i.status === "DONE").length,
        total: g.items.length,
        score: scorePercent(g.items, e.exerciseAttempts),
        firstTry: firstTryPercent(g.items, e.exerciseAttempts),
        suggested: suggestOutcome({ attended, items: g.items, attempts: e.exerciseAttempts }),
        saved: saved ? { outcome: saved.outcome, reason: saved.reason } : null,
      };
    });
    return {
      enrollmentId: e.id, studentId: e.studentId, name: e.student.name ?? "Student",
      endedAt: e.endedAt, joinedAt: e.joinedAt, wrapUpAt: e.wrapUpAt, familyNote: e.familyNote, attendance, lessons,
    };
  });
}
