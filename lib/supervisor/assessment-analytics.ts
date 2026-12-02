// @featuretrace:assessment-analytics — Progress vs level grouped by subject or tutor (each placement counts once), for template G charts.
// Layer: domain
// Related: lib/supervisor-analytics.ts (progressByYear: the per-student, per-year version)
//          app/dashboard/supervisor/assessment-analytics/page.tsx
// Tests: tests/api/assessment-analytics.test.ts
import { gapBucket } from "@/components/charts/scale";
import type { ProgressRow } from "@/lib/supervisor-analytics";

/** One row per group with each gap bucket counted; placements with no gap (no date of birth) are left out. Largest groups first. */
export function progressByGroup(items: { group: string; gap: number | null }[], limit = 8): ProgressRow[] {
  const rows = new Map<string, ProgressRow>();
  for (const it of items) {
    if (it.gap === null) continue;
    const row = rows.get(it.group) ?? { label: it.group, values: { behind2: 0, behind1: 0, within: 0, ahead: 0 }, n: 0 };
    row.values[gapBucket(it.gap)] += 1;
    row.n += 1;
    rows.set(it.group, row);
  }
  return [...rows.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).slice(0, limit);
}
