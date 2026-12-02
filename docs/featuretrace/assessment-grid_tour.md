# FeatureTrace Tour: `assessment-grid`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:assessment-grid` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/assessment-grid.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/assessment/AssessmentGridClient.tsx`

> Heat grid of students × subjects (template G drill-down): filters, CSV export, bulk placement.

**Data flow:** assessment page rows (centre students + placements) → filters → heat cells; Bulk place → POST /api/v1/student-placements/bulk

**Related files:**
- `app/dashboard/tutor/assessment/page.tsx`
- `lib/assessment-grid.ts (AGE_BANDS heat scale)`

---

**Step 2** — `app/dashboard/tutor/assessment/page.tsx`

> Assessment Grid (template G): KPI strip, then the heat grid of students × subjects.

**Data flow:** auth() → prisma (centre students + non-archived placements, active classes) → ageGap/ageBand/gridKpis → AssessmentGridClient

**Related files:**
- `app/dashboard/tutor/assessment/AssessmentGridClient.tsx`
- `lib/assessment-grid.ts`

---

### 🏛 Domain Layer

**Step 3** — `lib/assessment-grid.ts`

> Shaping for the tutor's assessment heat grid (students × subjects, coloured by age band).

**Data flow:** assessment page (placements + date of birth) → ageGap/ageBand → AssessmentGridClient cells; gridKpis → KPI strip (global)

**Related files:**
- `app/dashboard/tutor/assessment/page.tsx`
- `app/dashboard/tutor/assessment/AssessmentGridClient.tsx`

---

### 🧪 Test Layer

**Step 4** — `tests/api/assessment-grid.test.ts`

> Heat grid shaping: age gap, band, the band's heat colour and the KPI strip counts.

**Data flow:** tests → lib/assessment-grid.ts (global)

**Related files:**
- `lib/assessment-grid.ts`
- `app/dashboard/tutor/assessment/page.tsx`

---
