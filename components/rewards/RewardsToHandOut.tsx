// @featuretrace:reward-redemptions — AUD-ui-2 (+2b): "Rewards to hand out": prizes students chose (Waiting) and the ones decided (Done).
// Layer: frontend
// Data flow: auth() → rbac REWARD_REDEMPTION_DECIDE → AwardRedemption by redemptionWhere (the caller's centre) → RedemptionDecision (centre-scoped)
// Related: app/dashboard/supervisor/rewards/catalogue/page.tsx (Prize catalogue link, REWARD_CATALOGUE_MANAGE only)
//          app/dashboard/supervisor/rewards/page.tsx, app/dashboard/tutor/rewards/page.tsx (the same screen, own tab links)
//          components/rewards/RedemptionDecision.tsx
//          app/api/v1/award-redemptions/[id]/route.ts
//          lib/rewards/redemptions.ts
// Tests: tests/api/award-redemptions.test.ts
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import PageCrumb from "@/components/navigation/PageCrumb";
import { PageBody } from "@/components/templates";
import { Segmented } from "@/components/ui/Segmented";
import { Chip } from "@/components/ui/Chip";
import { textLink } from "@/components/list/ListToolbar";
import RedemptionDecision from "@/components/rewards/RedemptionDecision";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { REASON_MAX, redemptionWhere } from "@/lib/rewards/redemptions";

const select = {
  id: true,
  status: true,
  xpSpent: true,
  redeemedAt: true,
  fulfilledAt: true,
  notes: true,
  award: { select: { name: true, isActive: true } },
  student: { select: { name: true } },
} as const satisfies Prisma.AwardRedemptionSelect;

export type RewardsSearchParams = Promise<{ tab?: string }>;

/** The screen for supervisors, centre admins and tutors; `basePath` keeps its tab links in the caller's own area. */
export default async function RewardsToHandOut({ basePath, searchParams }: { basePath: string; searchParams: RewardsSearchParams }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.REWARD_REDEMPTION_DECIDE)) redirect("/dashboard");
  const { user } = session;
  const done = (await searchParams).tab === "done";

  // A super admin attached to a centre sees that centre's list here (the API lets them decide any).
  const centre: Prisma.AwardRedemptionWhereInput =
    user.role === "SUPER_ADMIN" && user.centerId ? { student: { centerId: user.centerId } } : await redemptionWhere(user);
  const [tz, rows, waitingCount] = await Promise.all([
    centreTimezone(user.centerId),
    prisma.awardRedemption.findMany({
      where: { ...centre, status: done ? { in: ["FULFILLED", "REJECTED"] } : "PENDING" },
      select,
      // ponytail: Done shows the latest 50 by request date (no decidedAt column); add one and a Pager if desks need more.
      orderBy: { redeemedAt: done ? "desc" : "asc" },
      take: done ? 50 : 200,
    }),
    prisma.awardRedemption.count({ where: { ...centre, status: "PENDING" } }),
  ]);

  return (
    <>
      <PageCrumb href="/dashboard" label="Home" />
      <PageBody>
        <header className="flex flex-col gap-1">
          <h1 className="text-[22px] font-semibold text-ink dark:text-white">Rewards to hand out</h1>
          <p className="text-sm text-ink-2 dark:text-gray-300">
            Prizes students chose with their Mastery points. Hand each one out, or turn it down and the points go back.
          </p>
          {hasPermission(session, Permissions.REWARD_CATALOGUE_MANAGE) && (
            <Link href="/dashboard/supervisor/rewards/catalogue" className={textLink}>Prize catalogue</Link>
          )}
        </header>

        <Segmented
          label="Show"
          value={done ? "done" : "waiting"}
          options={[
            { value: "waiting", label: `Waiting · ${waitingCount}`, href: basePath },
            { value: "done", label: "Done", href: `${basePath}?tab=done` },
          ]}
        />

        {rows.length === 0 ? (
          <div className="rounded-card border border-line bg-white px-6 py-8 text-center dark:border-gray-700 dark:bg-gray-800">
            <p className="text-base text-ink dark:text-white">
              {done ? "Nothing decided yet." : "No prizes waiting. When a student chooses a prize, it appears here and you get a notice."}
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {rows.map((r) => {
              const name = r.student.name ?? "Student";
              return (
                <li key={r.id} className="flex flex-col gap-3 rounded-card border border-line bg-white p-4 dark:border-gray-700 dark:bg-gray-800 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <h2 className="text-[15px] font-semibold text-ink dark:text-white">
                      {name} · {r.award.name}
                      {!r.award.isActive && (
                        <Chip bg="#F3F1EC" ink="#4A5260" className="ml-2 !text-xs">No longer on the shelf</Chip>
                      )}
                    </h2>
                    <p className="text-xs text-ink-2 dark:text-gray-300">
                      {r.xpSpent} Mastery points · asked {formatInZone(r.redeemedAt, tz, "dateTime")}
                    </p>
                    {done && (
                      <p className="text-xs text-ink-2 dark:text-gray-300">
                        {r.status === "FULFILLED"
                          ? `Handed out ${formatInZone(r.fulfilledAt, tz, "dateTime")}`
                          : `Turned down, points given back${r.notes ? `: ${r.notes}` : ""}`}
                      </p>
                    )}
                  </div>
                  {!done && (
                    <RedemptionDecision id={r.id} studentName={name.split(" ")[0]} awardName={r.award.name} points={r.xpSpent} reasonMax={REASON_MAX} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </PageBody>
    </>
  );
}
