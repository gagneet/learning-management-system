// @featuretrace:p7-admin — Curriculum ownership: platform rows have no centre; centre-authored rows supersede them for that centre.
// Layer: domain
// Related: lib/academic/curriculum.ts, app/admin/assessments/page.tsx
// Tests: tests/api/p7-admin-pages.test.ts

export function ownershipCounts(rows: { centreId: string | null }[]): { platform: number; centre: number } {
  let centre = 0;
  for (const r of rows) if (r.centreId) centre += 1;
  return { platform: rows.length - centre, centre };
}
