// @featuretrace:assessment-risk — Students at risk: the centre overview's risk signals, kept with their kind so the full page can filter
// them, merged one row per student with an owner (the tutor who placed them or taught them last).
// Layer: domain
// Data flow: Prisma (placements, lesson completions, attendance, catch-ups) → KindedSignal[] → mergeRiskKinds → assessment-risk page
// Related: app/dashboard/supervisor/assessment-risk/page.tsx
//          app/dashboard/supervisor/page.tsx (the overview's top-5 card computes the same signals)
//          lib/supervisor-analytics.ts (mergeRisk, attendanceWeeks)
// Tests: tests/api/supervisor-risk.test.ts
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { levelGap, mergeRisk, subjectWord, type RiskRow, type RiskSignal } from "@/lib/supervisor-analytics";

const DAY = 24 * 60 * 60 * 1000;

export * from "./risk-view";
import { capitalise, mergeRiskKinds, RISK_KINDS, type KindedSignal, type RiskKind } from "./risk-view";
import { decimalAge } from "@/lib/profile-rules";

export async function loadRisk(centreId: string | undefined, now: Date, timeZone: string) {
  const centre: { centreId?: string } = centreId ? { centreId } : {};
  const userCentre: Prisma.UserWhereInput = centreId ? { centerId: centreId } : {};
  const [students, noProgress, needsRevision, promotionOverdue, recentAttendance, overdueCatchups] = await Promise.all([
    prisma.user.findMany({
      where: { ...userCentre, role: "STUDENT" },
      select: {
        id: true,
        name: true,
        dateOfBirth: true,
        foundationYear: true,
        studentAgeAssessments: {
          where: { status: { not: "ARCHIVED" } },
          select: { subject: true, currentAge: { select: { ageYear: true, ageMonth: true } }, placedBy: { select: { name: true } } },
        },
      },
    }),
    prisma.studentAgeAssessment.findMany({
      where: { ...centre, status: { in: ["ACTIVE", "PROMOTION_PENDING"] }, lessonsCompleted: 0, placedAt: { lt: new Date(now.getTime() - 14 * DAY) } },
      select: { studentId: true, subject: true, placedBy: { select: { name: true } } },
    }),
    prisma.ageLessonCompletion.findMany({
      where: { ...centre, status: "NEEDS_REVISION" },
      select: { studentId: true, lesson: { select: { subject: true } }, placement: { select: { placedBy: { select: { name: true } } } } },
    }),
    prisma.studentAgeAssessment.findMany({
      where: { ...centre, readyForPromotion: true, status: "PROMOTION_PENDING", updatedAt: { lt: new Date(now.getTime() - 7 * DAY) } },
      select: { studentId: true, subject: true, placedBy: { select: { name: true } } },
    }),
    prisma.attendanceRecord.findMany({
      where: { ...centre, session: { startTime: { gte: new Date(now.getTime() - 56 * DAY), lte: now } } },
      select: { studentId: true, status: true, session: { select: { startTime: true, tutor: { select: { name: true } } } } },
    }),
    prisma.catchUpPackage.findMany({
      where: { ...centre, status: "OVERDUE" },
      select: { studentId: true, session: { select: { tutor: { select: { name: true } } } } },
    }),
  ]);

  const byId = new Map(students.map((s) => [s.id, s]));
  const signals: KindedSignal[] = [];
  const add = (studentId: string, kind: RiskKind, reason: string, tutor: string | null, promoteSubject?: string) => {
    const s = byId.get(studentId);
    if (s) signals.push({ studentId, name: s.name ?? "Student", reason: capitalise(reason), tutor, kind, promoteSubject });
  };
  for (const s of students) {
    const age = decimalAge(s.dateOfBirth, now, timeZone);
    if (age === null) continue;
    for (const p of s.studentAgeAssessments) {
      const gap = levelGap(age, p.currentAge.ageYear, p.currentAge.ageMonth);
      if (gap <= -2) add(s.id, "behind", `${Math.abs(gap).toFixed(1)} yrs behind in ${subjectWord(p.subject)}`, p.placedBy.name);
    }
  }
  for (const p of noProgress) add(p.studentId, "no-progress", `no ${subjectWord(p.subject)} lessons in 14+ days`, p.placedBy.name);
  for (const c of needsRevision) add(c.studentId, "needs-revision", `${subjectWord(c.lesson.subject)} lesson needs revision`, c.placement?.placedBy.name ?? null);
  for (const p of promotionOverdue) add(p.studentId, "promotion-overdue", `${subjectWord(p.subject)} promotion test overdue`, p.placedBy.name, p.subject);

  const attendanceBy = new Map<string, { at: Date; status: string; tutor: string | null }[]>();
  for (const a of recentAttendance) {
    const list = attendanceBy.get(a.studentId) ?? [];
    list.push({ at: a.session.startTime, status: a.status, tutor: a.session.tutor.name });
    attendanceBy.set(a.studentId, list);
  }
  const latestTutor = (id: string) => [...(attendanceBy.get(id) ?? [])].sort((a, b) => b.at.getTime() - a.at.getTime())[0]?.tutor ?? null;
  for (const [studentId, list] of attendanceBy) {
    const missed = list.filter((r) => r.status === "ABSENT").length;
    if (missed >= 2) add(studentId, "attendance", `missed ${missed} sessions`, latestTutor(studentId));
  }
  for (const c of overdueCatchups) add(c.studentId, "catch-up", "catch-up overdue", c.session.tutor.name);

  return { signals, attendanceBy, latestTutor, dateOfBirth: (id: string) => byId.get(id)?.dateOfBirth ?? null, foundationYear: (id: string) => byId.get(id)?.foundationYear ?? null };
}
