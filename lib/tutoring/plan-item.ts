// @featuretrace:tutoring-workspace — AUD-performance-1 (P-M1): the plan's "now" item, pure and import-free so client code can use it.
// Layer: domain
// Data flow: a session plan's items (already loaded, centre-scoped) → currentPlanItem → console checklist, student home, video tiles
// Related: lib/tutoring/workspace.ts (server loader; keeps lessonPlanOf and the curriculum out of the browser)
//          tests/api/client-boundary.test.ts (no client file reaches the Skill Map data)
// Tests: tests/api/tutoring-workspace.test.ts
import type { PlanItemStatus } from "@prisma/client";

/** The item in progress, else the first still to do (by order); null when nothing is left. */
export function currentPlanItem<T extends { order: number; status: PlanItemStatus }>(items: T[]): T | null {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  return sorted.find((i) => i.status === "IN_PROGRESS") ?? sorted.find((i) => i.status === "TODO") ?? null;
}
