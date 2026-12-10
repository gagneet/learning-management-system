// @featuretrace:student-awards — Shaping for the student's awards page: badges (no streaks), certificates, prize shelf states.
// Layer: domain
// Data flow: app/dashboard/student/gamification/page.tsx (Prisma rows) → these functions → components/student-awards/AwardsView.tsx
// Related: app/dashboard/student/gamification/page.tsx
//          app/dashboard/student/awards/page.tsx
//          docs/research/gamification-young-learners.md (§3–4: mastery points, no streaks, no ranks)
// Tests: tests/api/student-awards.test.ts
import type { BadgeCategory, RedemptionStatus, TuitionSubject } from "@prisma/client";
import { SUBJECT_NAME } from "@/lib/student-home";
import { XP_AWARDS, readBadgeCriteria, type BadgeRule } from "@/lib/config/gamification";
import { TERMS } from "@/lib/curriculum/terms";

/** How points are earned (research rule 1); the same amounts as XP_AWARDS in lib/config/gamification.ts. */
export const MASTERY_RULES: ReadonlyArray<{ points: number; label: string }> = [
  { points: XP_AWARDS.LESSON_MASTERED, label: "lesson or homework mastered" },
  { points: XP_AWARDS.GOAL_REACHED, label: "goal reached" },
  { points: XP_AWARDS.PROMOTION_PASSED, label: `${TERMS.levelTest} passed` },
  { points: XP_AWARDS.TUTOR_STAR, label: "star from your tutor" },
];

export interface BadgeTile {
  id: string;
  name: string;
  criteria: string;
  earned: boolean;
  category: BadgeCategory;
  /** R2-6: what the badge counts (picks its picture); null for a badge outside the tutoring set. */
  rule: BadgeRule | null;
}

/** Active badges, earned first. Archived (inactive) and streak badges are never shown (research rule 17), even when held. */
export function badgeTiles(
  defs: { id: string; name: string; description: string; category: BadgeCategory; isActive: boolean; criteria?: unknown }[],
  awards: { badgeId: string; awardedAt: Date }[],
): BadgeTile[] {
  const earned = new Set(awards.map((a) => a.badgeId));
  const tiles = defs
    .filter((d) => d.isActive && d.category !== "STREAK")
    .map((d) => ({ id: d.id, name: d.name, criteria: d.description, earned: earned.has(d.id), category: d.category, rule: readBadgeCriteria(d.criteria)?.type ?? null }));
  return [...tiles.filter((t) => t.earned), ...tiles.filter((t) => !t.earned)];
}

export type PrizeState = { kind: "choose" } | { kind: "need"; short: number } | { kind: "pending" };

export function prizeState(prize: { id: string; cost: number }, balance: number, pendingAwardIds: ReadonlySet<string>): PrizeState {
  if (pendingAwardIds.has(prize.id)) return { kind: "pending" };
  return prize.cost <= balance ? { kind: "choose" } : { kind: "need", short: prize.cost - balance };
}

const REDEMPTION_LABEL: Record<RedemptionStatus, string> = {
  PENDING: "Waiting for desk",
  FULFILLED: "Collected",
  REJECTED: "Not approved",
};

export const redemptionLabel = (s: RedemptionStatus) => REDEMPTION_LABEL[s];

export interface Certificates {
  earned: { id: string; title: string }[];
  next: { id: string; title: string; detail: string }[];
}

/** A certificate per promotion (or skipped level) so far, then the next one to earn in each subject. */
export function certificates(
  history: { id: string; subject: TuitionSubject; changeType: string; toAge: { australianYear: string | null } }[],
  levels: { placementId: string; subjectName: string; done: number; total: number; promotionNext: boolean }[],
): Certificates {
  return {
    earned: history
      .filter((h) => h.changeType === "PROMOTED" || h.changeType === "LEVEL_SKIPPED")
      .map((h) => ({ id: h.id, title: `${SUBJECT_NAME[h.subject]} ${h.toAge.australianYear ?? "new level"}` })),
    next: levels.map((l) => {
      const left = l.total - l.done;
      return {
        id: l.placementId,
        title: `${l.subjectName} · next level`,
        detail: l.promotionNext ? `Pass the ${TERMS.levelTest}` : `${left} lesson${left === 1 ? "" : "s"} to go`,
      };
    }),
  };
}
