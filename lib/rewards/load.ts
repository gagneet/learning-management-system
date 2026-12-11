// @featuretrace:rewards — Read side for the screens: a student's tutor stars and their class's group goal this week.
// @featuretrace:group-goals — AUD-ui-6: groupGoalForClass (tutor session page) and groupGoalForStudent read the class goal this centre week.
// Layer: domain
// Data flow: TutorStar · GroupGoal + AgeLessonCompletion (mastered this centre week) → student home, tutor session page (centre-scoped)
// Related: lib/rewards/stars.ts
//          lib/rewards/group-goal.ts
import type { Prisma, StarReason } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { MASTERY_THRESHOLD } from "@/lib/config/gamification";
import { starLabel } from "./stars";
import { groupGoalProgress, type GroupGoalProgress } from "./group-goal";
import { centreWeek } from "./weekly-run";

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
  return { total, recent: rows.map((r) => ({ id: r.id, reason: r.reason, label: starLabel(r.reason), note: r.note, tutorName: r.tutor?.name ?? "Your tutor", createdAt: r.createdAt })) };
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

/** A class's goal this centre week with shared progress (active, switched-on members count), or null. */
export type ClassGoalView = { title: string; className: string; daysLeft: number; masteredByStudent: Record<string, number> } & GroupGoalProgress;

async function goalThisWeek(where: Prisma.GroupGoalWhereInput, timeZone: string, now: Date): Promise<ClassGoalView | null> {
  const week = centreWeek(now, timeZone);
  const goal = await prisma.groupGoal.findFirst({
    where: { ...where, weekStart: week.key },
    select: {
      title: true,
      target: true,
      class: { select: { name: true, members: { where: { status: "ACTIVE", student: { deactivatedAt: null } }, select: { studentId: true } } } },
    },
  });
  if (!goal) return null;
  const mastered = await masteredSince(goal.class.members.map((m) => m.studentId), week.from);
  return { title: goal.title, className: goal.class.name, daysLeft: week.daysLeft, masteredByStudent: mastered, ...groupGoalProgress({ target: goal.target, masteredByStudent: mastered }) };
}

/** AUD-ui-6: the class's goal this week, for the tutor's session page. */
export function groupGoalForClass(classId: string, timeZone: string, now: Date = new Date()): Promise<ClassGoalView | null> {
  return goalThisWeek({ classId }, timeZone, now);
}

/** The goal for the student's class this week, with shared progress (null when their class has none). */
export type GroupGoalView = { title: string; className: string; mine: number; daysLeft: number } & GroupGoalProgress;

export async function groupGoalForStudent(studentId: string, timeZone: string, now: Date = new Date()): Promise<GroupGoalView | null> {
  const g = await goalThisWeek({ class: { members: { some: { studentId, status: "ACTIVE" } } } }, timeZone, now);
  if (!g) return null;
  const { masteredByStudent, ...rest } = g;
  return { ...rest, mine: masteredByStudent[studentId] ?? 0 };
}
