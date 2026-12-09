// @featuretrace:student-awards — "My prizes": the prize shelf plus what the student chose and whether the desk has it ready (AwardRedemption.status).
// Layer: frontend
// Data flow: auth() → gamificationFor(centre).prizeShop (else 404) → Prisma (own redemptions, centre prizes) → PrizeShelf + history
// Related: components/student-awards/AwardsView.tsx (PrizeShelf)
//          lib/student-awards.ts
//          app/api/v1/awards/[id]/redeem/route.ts
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { gamificationFor } from "@/lib/gamification-settings";
import { masteryPoints } from "@/lib/config/gamification";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { relativeDay } from "@/lib/student-home";
import { prizeState, redemptionLabel } from "@/lib/student-awards";
import { PrizeShelf } from "@/components/student-awards/AwardsView";
import { Chip } from "@/components/ui/Chip";
import type { RedemptionStatus } from "@prisma/client";

const STATUS_TINT: Record<RedemptionStatus, { bg: string; ink: string }> = {
  PENDING: { bg: "#FFF6E8", ink: "#9A4A0C" },
  FULFILLED: { bg: "#E9F5EE", ink: "#1E5A33" },
  REJECTED: { bg: "#F3F1EC", ink: "#4A5260" },
};

export default async function AwardsRedemptionPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");
  // Prize shop is a centre opt-in, off by default.
  if (!(await gamificationFor(user.centerId)).prizeShop || !user.centerId) notFound();

  const now = new Date();
  const [tz, profile, awards, redemptions] = await Promise.all([
    centreTimezone(user.centerId),
    prisma.gamificationProfile.findUnique({ where: { userId: user.id }, select: { xp: true, totalXP: true } }),
    prisma.award.findMany({ where: { centreId: user.centerId, isActive: true }, select: { id: true, name: true, xpCost: true, imageUrl: true }, orderBy: { xpCost: "asc" } }),
    prisma.awardRedemption.findMany({
      where: { studentId: user.id },
      select: { id: true, status: true, xpSpent: true, redeemedAt: true, award: { select: { id: true, name: true } } },
      orderBy: { redeemedAt: "desc" },
    }),
  ]);
  const balance = masteryPoints(profile);
  const pending = new Set(redemptions.filter((r) => r.status === "PENDING").map((r) => r.award.id));

  return (
    <main id="main-content" className="flex flex-col gap-6 px-4 pb-12 pt-8 sm:px-10">
      <header>
        <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[34px] dark:text-white">My prizes</h1>
        <p className="mt-1.5 font-read text-[17px] text-ink-2 dark:text-gray-300">
          You have <strong className="font-semibold text-ink dark:text-white">{balance} points</strong>. Choose a prize and collect it at the front desk.
        </p>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <PrizeShelf prizes={awards.map((a) => ({ id: a.id, name: a.name, cost: a.xpCost, imageUrl: a.imageUrl, state: prizeState({ id: a.id, cost: a.xpCost }, balance, pending) }))} />
        <section className="flex flex-col gap-3.5 rounded-card-student border border-[#E2E8E6] bg-white px-[26px] py-6 dark:border-gray-700 dark:bg-gray-800">
          <h2 className="text-xl font-semibold text-ink dark:text-white">Prizes I chose</h2>
          {redemptions.length === 0 ? (
            <p className="text-sm text-ink-2 dark:text-gray-300">Nothing chosen yet.</p>
          ) : (
            <ul>
              {redemptions.map((r) => (
                <li key={r.id} className="flex items-center gap-3 border-t border-[#EEF2F1] py-2.5 dark:border-gray-700">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <strong className="text-[15px] font-medium text-ink dark:text-white">{r.award.name}</strong>
                    <span className="text-[13px] text-ink-2 dark:text-gray-300">
                      {relativeDay(r.redeemedAt, now, tz)} · {r.xpSpent} points
                    </span>
                  </div>
                  <Chip bg={STATUS_TINT[r.status].bg} ink={STATUS_TINT[r.status].ink} className="!text-xs">
                    {redemptionLabel(r.status)}
                  </Chip>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
