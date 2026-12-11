// @featuretrace:reward-redemptions — AUD-ui-2: "Rewards to hand out" for centre admins and supervisors.
// Layer: frontend
// Data flow: searchParams → RewardsToHandOut (rbac REWARD_REDEMPTION_DECIDE, redemptionWhere) (centre-scoped)
// Related: components/rewards/RewardsToHandOut.tsx
// Tests: tests/api/award-redemptions.test.ts
import RewardsToHandOut, { type RewardsSearchParams } from "@/components/rewards/RewardsToHandOut";

export default function RewardsPage({ searchParams }: { searchParams: RewardsSearchParams }) {
  return RewardsToHandOut({ basePath: "/dashboard/supervisor/rewards", searchParams });
}
