// @featuretrace:gamification — The student's one rewards page ("My awards"): levels, mastery points + rules, badges, certificates, tutor stars, prize shelf. No leaderboard, no streak, no XP level.
// @featuretrace:student-awards — Loads the student's own rows and shapes them with lib/student-awards.ts; 404 while the centre's rewards are off.
// Layer: frontend
// Data flow: auth() → gamificationFor(centre) → Prisma (own rows) → lib/student-awards.ts → AwardsView
// Related: lib/gamification-settings.ts
//          lib/student-awards.ts
//          components/student-awards/AwardsView.tsx
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { gamificationFor } from "@/lib/gamification-settings";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { relativeDay, subjectLevels } from "@/lib/student-home";
import { withLessonsRequired } from "@/lib/academic/promotion-readiness-db";
import { badgeTiles, certificates, prizeState } from "@/lib/student-awards";
import AwardsView from "@/components/student-awards/AwardsView";
import { starLabel } from "@/lib/rewards/stars";
import { masteryPoints } from "@/lib/config/gamification";
import { studentBand } from "@/lib/student-band";

export default async function StudentGamificationPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");
  const settings = await gamificationFor(user.centerId);
  if (!settings.enabled) notFound();

  const centreId = user.centerId ?? undefined;
  const now = new Date();
  const [me, tz, profile, defs, awards, placements, history, recognitions, prizes, pending] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id }, select: { dateOfBirth: true } }),
    centreTimezone(centreId),
    prisma.gamificationProfile.findUnique({ where: { userId: user.id }, select: { xp: true, totalXP: true } }),
    prisma.badgeDefinition.findMany({ where: { isActive: true }, select: { id: true, name: true, description: true, category: true, isActive: true, criteria: true }, orderBy: [{ category: "asc" }, { name: "asc" }] }),
    prisma.badgeAward.findMany({ where: { userId: user.id }, select: { badgeId: true, awardedAt: true } }),
    prisma.studentAgeAssessment.findMany({
      where: { studentId: user.id, centreId, status: { notIn: ["ARCHIVED", "COMPLETED"] } },
      select: { id: true, subject: true, centreId: true, currentAgeId: true, lessonsCompleted: true, status: true, readyForPromotion: true, currentAge: { select: { ageYear: true, ageMonth: true, australianYear: true } } },
      orderBy: { subject: "asc" },
    }),
    prisma.ageAssessmentHistory.findMany({
      where: { studentId: user.id, centreId, changeType: { in: ["PROMOTED", "LEVEL_SKIPPED"] } },
      select: { id: true, subject: true, changeType: true, toAge: { select: { australianYear: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.tutorStar.findMany({
      where: { studentId: user.id },
      select: { id: true, reason: true, note: true, createdAt: true, tutor: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    settings.prizeShop && centreId
      ? prisma.award.findMany({ where: { centreId, isActive: true }, select: { id: true, name: true, xpCost: true, imageUrl: true }, orderBy: { xpCost: "asc" } })
      : Promise.resolve([]),
    settings.prizeShop
      ? prisma.awardRedemption.findMany({ where: { studentId: user.id, status: "PENDING" }, select: { awardId: true } })
      : Promise.resolve([]),
  ]);

  const balance = masteryPoints(profile);
  const levels = subjectLevels(await withLessonsRequired(placements), me?.dateOfBirth ?? null, now, tz);
  const pendingIds = new Set(pending.map((p) => p.awardId));

  return (
    <AwardsView
      data={{
        levels,
        points: balance,
        badges: badgeTiles(defs, awards),
        certificates: certificates(history, levels),
        stars: recognitions.map((r) => ({
          id: r.id,
          text: `${starLabel(r.reason)}${r.note ? `: ${r.note}` : ""} · ${r.tutor?.name ?? "Your tutor"}`,
          when: relativeDay(r.createdAt, now, tz),
        })),
        prizeShop: settings.prizeShop,
        balance,
        young: studentBand(me?.dateOfBirth ?? null, now, tz) === "young",
        prizes: prizes.map((p) => ({ id: p.id, name: p.name, cost: p.xpCost, imageUrl: p.imageUrl, state: prizeState({ id: p.id, cost: p.xpCost }, balance, pendingIds) })),
      }}
    />
  );
}
