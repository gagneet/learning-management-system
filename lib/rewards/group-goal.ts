// @featuretrace:rewards — Group goal: one shared number for a class this week ("we mastered 8 of 12 lessons"); nobody is ranked.
// Layer: domain
// Data flow: GroupGoal (class, week, target) + lessons mastered by members this week → groupGoalProgress → student home / tutor console
// Related: lib/rewards/load.ts
// Tests: tests/api/rewards-mastery.test.ts

export interface GroupGoalProgress {
  done: number;
  target: number;
  pct: number;
  reached: boolean;
}

export function groupGoalProgress({ target, masteredByStudent }: { target: number; masteredByStudent: Record<string, number> }): GroupGoalProgress {
  const done = Object.values(masteredByStudent).reduce((a, b) => a + Math.max(0, b), 0);
  const t = Math.max(1, target);
  return { done, target: t, pct: Math.min(100, Math.round((done / t) * 100)), reached: done >= t };
}
