// @featuretrace:rewards — Read side for the screens: a student's tutor stars, their class's group goal this week, their weekly run.
// Layer: domain
// Data flow: TutorStar · GroupGoal + AgeLessonCompletion (mastered this week) · AttendanceRecord + CatchUpPackage → student home, awards, parent dashboard
// Related: lib/rewards/stars.ts
//          lib/rewards/group-goal.ts
//          lib/rewards/weekly-run.ts
import type { StarReason } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { MASTERY_THRESHOLD } from "@/lib/config/gamification";
import { starLabel } from "./stars";
import { groupGoalProgress, type GroupGoalProgress } from "./group-goal";
import { weekStart, weeklyRun, type RunWeek, type WeekAttendance } from "./weekly-run";

export interface StarView {
  id: string;
  reason: StarReason;
  label: string;
  note: string | null;
  tutorName: string;
  createdAt: Date;
}

export async function starsForStudent(studentId: string, take = 10): Promise<{ total: number; recent: StarView[] }> {
  const [total, rows] = await Promise.all([
    prisma.tutorStar.count({ where: { studentId } }),
    prisma.tutorStar.findMany({
      where: { studentId },
      orderBy: { createdAt: "desc" },
      take,
      select: { id: true, reason: true, note: true, createdAt: true, tutor: { select: { name: true } } },
    }),
  ]);
  return { total, recent: rows.map((r) => ({ id: r.id, reason: r.reason, label: starLabel(r.reason), note: r.note, tutorName: r.tutor.name ?? "Your tutor", createdAt: r.createdAt })) };
}

/** Lessons mastered (marked ≥ threshold) by each student since `since`. */
async function masteredSince(studentIds: string[], since: Date): Promise<Record<string, number>> {
  const rows = await prisma.ageLessonCompletion.groupBy({
    by: ["studentId"],
    where: { studentId: { in: studentIds }, status: "MARKED", gradedAt: { gte: since }, percentageScore: { gte: MASTERY_THRESHOLD } },
    _count: { _all: true },
  });
  return Object.fromEntries(studentIds.map((id) => [id, rows.find((r) => r.studentId === id)?._count._all ?? 0]));
}

/** The goal for the student's class this week, with shared progress (null when their class has none). */
export async function groupGoalForStudent(studentId: string, now: Date = new Date()): Promise<({ title: string; className: string } & GroupGoalProgress) | null> {
  const week = weekStart(now);
  const goal = await prisma.groupGoal.findFirst({
    where: { weekStart: week, class: { members: { some: { studentId } } } },
    select: { title: true, target: true, class: { select: { name: true, members: { select: { studentId: true } } } } },
  });
  if (!goal) return null;
  const mastered = await masteredSince(goal.class.members.map((m) => m.studentId), week);
  return { title: goal.title, className: goal.class.name, ...groupGoalProgress({ target: goal.target, masteredByStudent: mastered }) };
}

/** The last `weeks` weeks of attendance as a run (oldest first). */
export async function weeklyRunForStudent(studentId: string, weeks = 6, now: Date = new Date()): Promise<{ weeks: { start: Date; state: RunWeek }[]; length: number }> {
  const starts = Array.from({ length: weeks }, (_, i) => {
    const d = weekStart(now);
    d.setUTCDate(d.getUTCDate() - 7 * (weeks - 1 - i));
    return d;
  });
  const records = await prisma.attendanceRecord.findMany({
    where: { studentId, session: { startTime: { gte: starts[0], lte: now } }, status: { in: ["PRESENT", "LATE", "ABSENT"] } },
    select: { status: true, session: { select: { startTime: true } }, catchUpPackage: { select: { status: true } } },
  });
  const buckets: WeekAttendance[] = starts.map(() => ({ attended: 0, absent: 0, repaired: 0 }));
  for (const r of records) {
    const i = starts.findIndex((s, k) => r.session.startTime >= s && (k === starts.length - 1 || r.session.startTime < starts[k + 1]));
    if (i < 0) continue;
    if (r.status === "ABSENT") {
      buckets[i].absent += 1;
      if (r.catchUpPackage?.status === "COMPLETED") buckets[i].repaired += 1;
    } else buckets[i].attended += 1;
  }
  const run = weeklyRun(buckets);
  return { weeks: starts.map((start, i) => ({ start, state: run.weeks[i] })), length: run.length };
}
