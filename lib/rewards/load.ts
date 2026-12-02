// @featuretrace:rewards — Read side for the screens: a student's tutor stars and their class's group goal this week.
// Layer: domain
// Data flow: TutorStar · GroupGoal + AgeLessonCompletion (mastered this week) → student home, awards, parent dashboard
// Related: lib/rewards/stars.ts
//          lib/rewards/group-goal.ts
import type { StarReason } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { MASTERY_THRESHOLD } from "@/lib/config/gamification";
import { starLabel } from "./stars";
import { groupGoalProgress, type GroupGoalProgress } from "./group-goal";
import { weekStart } from "./weekly-run";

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

/** The goal for the student's class this week, with shared progress (null when their class has none). */
export type GroupGoalView = { title: string; className: string; mine: number; daysLeft: number } & GroupGoalProgress;

export async function groupGoalForStudent(studentId: string, now: Date = new Date()): Promise<GroupGoalView | null> {
  const week = weekStart(now);
  const goal = await prisma.groupGoal.findFirst({
    where: { weekStart: week, class: { members: { some: { studentId } } } },
    select: { title: true, target: true, class: { select: { name: true, members: { select: { studentId: true } } } } },
  });
  if (!goal) return null;
  const mastered = await masteredSince(goal.class.members.map((m) => m.studentId), week);
  const daysLeft = Math.max(0, 7 - Math.floor((now.getTime() - week.getTime()) / 86_400_000) - 1);
  return { title: goal.title, className: goal.class.name, mine: mastered[studentId] ?? 0, daysLeft, ...groupGoalProgress({ target: goal.target, masteredByStudent: mastered }) };
}
