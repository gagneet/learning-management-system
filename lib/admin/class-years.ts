// @featuretrace:admin-screens — R2-12: a class's year range in Australian school years (Foundation–Year 12), From ≤ To.
// Layer: domain
// Data flow: form value → parseYearRange → ClassCohort.gradeMin/gradeMax (0 = Foundation) (centre-scoped)
// Related: app/api/academic/classes/route.ts, app/api/academic/classes/[id]/route.ts, app/admin/classes/create/CreateClassForm.tsx,
//          app/admin/classes/[id]/edit/EditClassForm.tsx
// Tests: tests/api/admin-screens.test.ts
import { yearLabel } from "@/lib/curriculum/terms";

/** Foundation (0) … Year 12, for the From Year / To Year selects. */
export const SCHOOL_YEARS: { value: number; label: string }[] = Array.from({ length: 13 }, (_, y) => ({ value: y, label: yearLabel(y) }));

const one = (v: unknown): number | null | undefined => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isInteger(n) && n >= 0 && n <= 12 ? n : undefined;
};

/** Blank = no limit. Refuses anything outside Foundation–Year 12, and From after To. */
export function parseYearRange(from: unknown, to: unknown): { ok: true; from: number | null; to: number | null } | { ok: false; error: string } {
  const f = one(from);
  const t = one(to);
  if (f === undefined || t === undefined) return { ok: false, error: "From Year and To Year must be Foundation to Year 12." };
  if (f !== null && t !== null && f > t) return { ok: false, error: "From Year must be the same as or before To Year." };
  return { ok: true, from: f, to: t };
}
