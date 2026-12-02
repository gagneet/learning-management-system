// @featuretrace:assessor-moderation — Moderation: read a stored WorkMark rubric back into criterion rows for the second marker.
// Layer: domain
// Data flow: WorkMark.rubric (Json) → rubricScores → app/dashboard/assessor/moderation/page.tsx
// Related: lib/marking/load.ts (saveMark writes the rubric, loadModeration reads it)
// Tests: tests/api/p7-admin-pages.test.ts

export interface RubricScore {
  criterion: string;
  score: number | null;
  max: number;
}

/** Stored shape: [{ criterion, score, max }]. Anything else reads as no scores. */
export function rubricScores(json: unknown): RubricScore[] {
  if (!Array.isArray(json)) return [];
  const out: RubricScore[] = [];
  for (const r of json) {
    if (!r || typeof r !== "object") return [];
    const { criterion, score, max } = r as Record<string, unknown>;
    if (typeof criterion !== "string" || (score !== null && typeof score !== "number") || typeof max !== "number") return [];
    out.push({ criterion, score: score as number | null, max });
  }
  return out;
}
