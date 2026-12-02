// @featuretrace:assessment-grid — Shaping for the tutor's assessment heat grid (students × subjects, coloured by age band).
// Layer: domain
// Data flow: assessment page (placements + date of birth) → ageGap/ageBand → AssessmentGridClient cells; gridKpis → KPI strip (global)
// Related: app/dashboard/tutor/assessment/page.tsx
//          app/dashboard/tutor/assessment/AssessmentGridClient.tsx
// Tests: tests/api/assessment-grid.test.ts

export type AgeBand = "ABOVE" | "ON_LEVEL" | "SLIGHTLY_BELOW" | "BELOW" | "SIGNIFICANTLY_BELOW";

/** Level age minus chronological age, in years to one decimal (negative = working below age). */
export function ageGap(chronoAge: number, ageYear: number, ageMonth: number): number {
  return Math.round((ageYear + ageMonth / 12 - chronoAge) * 10) / 10;
}

export function ageBand(gap: number): AgeBand {
  if (gap >= 0.5) return "ABOVE";
  if (gap >= -0.5) return "ON_LEVEL";
  if (gap >= -1.0) return "SLIGHTLY_BELOW";
  if (gap >= -2.0) return "BELOW";
  return "SIGNIFICANTLY_BELOW";
}

/**
 * Heat scale, in band order: `cell` is the light fill (ink text stays ≥ 4.5:1 on it), `swatch` the legend/edge colour.
 * The band word is always printed in the cell too — colour is never the only signal.
 */
export const AGE_BANDS: { key: AgeBand; label: string; filter: string; cell: string; swatch: string }[] = [
  { key: "ABOVE", label: "Above", filter: "Above level", cell: "#E3F0F8", swatch: "#2F62B8" },
  { key: "ON_LEVEL", label: "On Level", filter: "On level", cell: "#E9F5EE", swatch: "#2E7D4F" },
  { key: "SLIGHTLY_BELOW", label: "Slightly Below", filter: "Slightly below", cell: "#FCF5DD", swatch: "#C9970F" },
  { key: "BELOW", label: "Below", filter: "Below", cell: "#FBEADB", swatch: "#C0601A" },
  { key: "SIGNIFICANTLY_BELOW", label: "Sig. Below", filter: "Significantly below", cell: "#F8DCD8", swatch: "#C2362B" },
];

type Placement = { readyForPromotion: boolean; ageBand: string | null } | null;

export function gridKpis(rows: { placements: Record<string, Placement> }[], subjects: string[]) {
  let placed = 0;
  let ready = 0;
  let below = 0;
  for (const r of rows) {
    if (subjects.some((s) => r.placements[s])) placed += 1;
    for (const s of subjects) {
      const p = r.placements[s];
      if (p?.readyForPromotion) ready += 1;
      if (p?.ageBand === "BELOW" || p?.ageBand === "SIGNIFICANTLY_BELOW") below += 1;
    }
  }
  return { students: rows.length, placed, ready, below };
}
