// @featuretrace:badges — R2-6: the one function that awards badges. Counts the student's own records against each active
//                       badge's criteria and awards what is newly earned (once: BadgeAward unique on user+badge), telling
//                       the student and their parent. Never takes a badge back (decision 2026-12-09: moderation keeps it).
// Layer: domain
// Data flow: lesson mark (lesson-completions route, lib/marking/load.ts release) · wrap-up · attendance (single + bulk)
//            · catch-up finished → awardBadgesFor(studentId, centreId) → BadgeAward + Notification (centre-scoped)
// Related: lib/config/gamification.ts (TUTORING_BADGES, BADGE_RULES)
//          lib/gamification-settings.ts
//          lib/academic/promotion-readiness.ts
//          app/api/v1/student-placements/[id]/lesson-completions/route.ts
//          lib/marking/load.ts
//          app/api/academic/sessions/[sessionId]/wrap-up/route.ts
//          app/api/academic/sessions/[sessionId]/attendance/route.ts
//          app/api/academic/attendance/bulk/route.ts
//          app/api/catchups/[id]/route.ts
// Tests: tests/api/badges.test.ts
import { prisma } from "@/lib/prisma";
import { gamificationFor } from "@/lib/gamification-settings";
import { isMastered } from "@/lib/academic/promotion-readiness";
import { masteryRulesFor } from "@/lib/tutoring/mastery-rules-db";
import { DEFAULT_RULES } from "@/lib/tutoring/mastery-rules";
import { badgeEarned, readBadgeCriteria, type BadgeFacts } from "@/lib/config/gamification";
import { createNotification } from "@/lib/notifications";

/** What the student has done, counted from their own records. */
async function badgeFacts(studentId: string, centreId: string): Promise<BadgeFacts> {
  const [completions, rules, ready, promoted, catchUps, repeats, attended] = await Promise.all([
    prisma.ageLessonCompletion.findMany({
      where: { studentId, status: { in: ["MARKED", "COMPLETED"] } },
      select: { lessonId: true, status: true, percentageScore: true, score: true, maxScore: true },
    }),
    masteryRulesFor(centreId, [studentId]),
    prisma.studentAgeAssessment.count({ where: { studentId, readyForPromotion: true } }),
    prisma.ageAssessmentHistory.count({ where: { studentId, changeType: { in: ["PROMOTED", "LEVEL_SKIPPED"] } } }),
    prisma.catchUpPackage.findMany({ where: { studentId, status: "COMPLETED" }, select: { completedAt: true, dueDate: true } }),
    prisma.sessionOutcome.findMany({ where: { outcome: "REPEAT", ageLessonId: { not: null }, enrollment: { studentId } }, select: { ageLessonId: true } }),
    prisma.attendanceRecord.count({ where: { studentId, status: { in: ["PRESENT", "LATE"] } } }),
  ]);
  const passMark = (rules.get(studentId) ?? DEFAULT_RULES).passMark;
  const mastered = new Set(completions.filter((c) => isMastered(c, passMark)).map((c) => c.lessonId));
  return {
    lessons_mastered: mastered.size,
    level_finished: ready + promoted,
    catchup_on_time: catchUps.filter((c) => c.completedAt && c.completedAt <= c.dueDate).length,
    // ponytail: "needed another go" = the tutor chose Repeat in a wrap-up; a mark below the pass mark that was later
    // raised leaves no history (the completion row is updated in place). Add a mark history if that should count.
    tried_again: new Set(repeats.map((r) => r.ageLessonId).filter((id): id is string => id !== null && mastered.has(id))).size,
    sessions_attended: attended,
  };
}

/** Awards every active badge the student has newly earned; returns their names. Never throws: the caller's save stands. */
export async function awardBadgesFor(studentId: string, centreId: string): Promise<string[]> {
  try {
    if (!(await gamificationFor(centreId)).enabled) return [];
    const [defs, held] = await Promise.all([
      prisma.badgeDefinition.findMany({ where: { isActive: true }, select: { id: true, name: true, criteria: true } }),
      prisma.badgeAward.findMany({ where: { userId: studentId }, select: { badgeId: true } }),
    ]);
    const heldIds = new Set(held.map((h) => h.badgeId));
    const open = defs.flatMap((d) => {
      const criteria = readBadgeCriteria(d.criteria);
      return criteria && !heldIds.has(d.id) ? [{ ...d, criteria }] : [];
    });
    if (open.length === 0) return [];

    const facts = await badgeFacts(studentId, centreId);
    const earned: string[] = [];
    for (const d of open.filter((o) => badgeEarned(o.criteria, facts))) {
      // skipDuplicates: a concurrent caller that got there first wins, and only the winner notifies.
      const { count } = await prisma.badgeAward.createMany({ data: [{ userId: studentId, badgeId: d.id }], skipDuplicates: true });
      if (count === 1) earned.push(d.name);
    }
    if (earned.length > 0) await notifyEarned(studentId, earned);
    return earned;
  } catch (e) {
    console.error("Badge award failed:", e);
    return [];
  }
}

async function notifyEarned(studentId: string, names: string[]) {
  const student = await prisma.user.findUnique({ where: { id: studentId }, select: { name: true, parentId: true } });
  const rows = names.flatMap((badgeName) => [
    createNotification("ACHIEVEMENT_EARNED", studentId, { badgeName }),
    ...(student?.parentId ? [createNotification("CHILD_BADGE_EARNED", student.parentId, { badgeName, studentName: student.name ?? "Your child", studentId })] : []),
  ]);
  await prisma.notification.createMany({
    data: rows.map((n) => ({ type: n.type, userId: n.userId, title: n.title, message: n.message, link: n.link, priority: n.priority, data: { badgeName: n.data?.badgeName ?? null } })),
  });
}
