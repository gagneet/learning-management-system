// @featuretrace:assessment-analytics — Assessment Analytics (template G): placement KPIs, progress vs level by year group, subject
// and tutor, a subject breakdown and the last 30 days of level changes.
// Layer: frontend
// Data flow: auth → Prisma (placements, promotion attempts, history; centre-scoped) → progressByYear / progressByGroup → AssessmentAnalyticsView
// Related: lib/supervisor/assessment-analytics.ts
//          lib/supervisor-analytics.ts
//          app/dashboard/supervisor/assessment-analytics/AssessmentAnalyticsView.tsx
// Tests: tests/api/assessment-analytics.test.ts, tests/assessment-phase3-ui.spec.ts
import { formatInZone } from "@/lib/academic/timezone";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { levelGap, progressByYear, subjectWord, type ProgressStudent } from "@/lib/supervisor-analytics";
import { subjectName } from "@/lib/parent-overview";
import { progressByGroup } from "@/lib/supervisor/assessment-analytics";
import { AssessmentAnalyticsView, type AnalyticsData } from "./AssessmentAnalyticsView";
import { decimalAge } from "@/lib/profile-rules";

const DAY = 24 * 60 * 60 * 1000;
const CHANGE: Record<string, string> = {
  INITIAL_PLACEMENT: "Placed",
  PROMOTED: "Promoted",
  LEVEL_SKIPPED: "Skipped a level",
  REGRESSED: "Moved back",
  MANUAL_OVERRIDE: "Manual change",
};

export default async function AssessmentAnalyticsPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const { user } = session;
  if (user.role !== "CENTER_ADMIN" && user.role !== "CENTER_SUPERVISOR" && user.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  const centre = user.role === "SUPER_ADMIN" ? {} : { centreId: user.centerId };
  const now = new Date();
  const since = new Date(now.getTime() - 30 * DAY);

  const [placements, attempts, promoted, recentHistory, tz] = await Promise.all([
    prisma.studentAgeAssessment.findMany({
      where: { ...centre, status: { not: "ARCHIVED" } },
      select: {
        subject: true,
        readyForPromotion: true,
        lessonsCompleted: true,
        studentId: true,
        student: { select: { dateOfBirth: true, foundationYear: true } },
        placedBy: { select: { name: true } },
        currentAge: { select: { ageYear: true, ageMonth: true } },
      },
    }),
    prisma.agePromotionAttempt.count({ where: { ...centre, startedAt: { gte: since } } }),
    prisma.agePromotionAttempt.count({ where: { ...centre, startedAt: { gte: since }, outcome: "PROMOTED" } }),
    prisma.ageAssessmentHistory.findMany({
      where: { ...centre, createdAt: { gte: since } },
      include: {
        student: { select: { name: true } },
        toAge: { select: { displayLabel: true, australianYear: true } },
        fromAge: { select: { displayLabel: true, australianYear: true } },
        changedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    centreTimezone(user.centerId),
  ]);

  // Per placement: the level gap (null without a date of birth).
  const withGap = placements.map((p) => {
    const age = decimalAge(p.student.dateOfBirth, now, tz);
    return { ...p, gap: age === null ? null : levelGap(age, p.currentAge.ageYear, p.currentAge.ageMonth) };
  });

  // Per student (for the year-group chart): their placements' levels.
  const byStudent = new Map<string, ProgressStudent>();
  for (const p of placements) {
    const s = byStudent.get(p.studentId) ?? { dob: p.student.dateOfBirth, foundationYear: p.student.foundationYear, levels: [] };
    s.levels.push(p.currentAge);
    byStudent.set(p.studentId, s);
  }

  const subjects = new Map<string, { total: number; ready: number; below: number; lessons: number }>();
  for (const p of withGap) {
    const s = subjects.get(p.subject) ?? { total: 0, ready: 0, below: 0, lessons: 0 };
    s.total += 1;
    if (p.readyForPromotion) s.ready += 1;
    if (p.gap !== null && p.gap <= -1) s.below += 1;
    s.lessons += p.lessonsCompleted;
    subjects.set(p.subject, s);
  }

  const date = (d: Date) => formatInZone(d, tz, "dayMonth");
  const data: AnalyticsData = {
    kpis: {
      placements: placements.length,
      students: byStudent.size,
      ready: placements.filter((p) => p.readyForPromotion).length,
      lessons: placements.reduce((a, p) => a + p.lessonsCompleted, 0),
      attempts,
      promoted,
      noDob: withGap.filter((p) => p.gap === null).length,
    },
    byYear: progressByYear([...byStudent.values()], now, tz),
    bySubject: progressByGroup(withGap.map((p) => ({ group: subjectName(p.subject), gap: p.gap }))),
    byTutor: progressByGroup(withGap.map((p) => ({ group: p.placedBy.name ?? "Unknown", gap: p.gap }))),
    subjects: [...subjects.entries()]
      .sort(([, a], [, b]) => b.total - a.total)
      .map(([subject, s]) => ({
        subject: subjectName(subject),
        total: s.total,
        ready: s.ready,
        below: s.below,
        avgLessons: Math.round((s.lessons / s.total) * 10) / 10,
      })),
    history: recentHistory.map((h) => ({
      id: h.id,
      student: h.student.name ?? "Unknown",
      change: CHANGE[h.changeType] ?? h.changeType,
      tone: h.changeType === "PROMOTED" || h.changeType === "LEVEL_SKIPPED" ? "up" : h.changeType === "REGRESSED" ? "down" : "neutral",
      from: h.fromAge ? (h.fromAge.australianYear ?? h.fromAge.displayLabel) : null,
      to: h.toAge.australianYear ?? h.toAge.displayLabel,
      subject: subjectWord(h.subject),
      by: h.changedBy.name ?? "Unknown",
      when: date(h.createdAt),
    })),
  };

  return <AssessmentAnalyticsView d={data} />;
}
