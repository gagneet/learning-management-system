# FeatureTrace Tour: `tutoring-levels`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutoring-levels` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `AssessmentAge` |
| Test files | `tests/api/tutoring-levels.test.ts`, `tests/tutoring-levels.spec.ts` |
| Files in chain | 5 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/parent/assessment/ParentAssessmentClient.tsx`

> Parent assessment UI; renders only family (Year level) labels.

**Data flow:** page.tsx props (already Year levels) → placement cards, history, comparison (centre-scoped)

**Related files:**
- `app/dashboard/parent/assessment/page.tsx`
- `lib/tutoring/levels.ts`

---

**Step 2** — `app/dashboard/parent/assessment/page.tsx`

> Parent assessment page: converts every level to a Year level on the server.

**Data flow:** this page → prisma.user.findMany (children placements) → levelLabel(FAMILY) → ParentAssessmentClient (centre-scoped)

**Related files:**
- `lib/tutoring/levels.ts`
- `app/dashboard/parent/assessment/ParentAssessmentClient.tsx`

---

### 🏛 Domain Layer

**Step 3** — `lib/tutoring/levels.ts`

> Owner of level labels: Year level for families, assessment age + Year level for staff.

**Data flow:** AssessmentAge {displayLabel, australianYear} + session role → levelLabel (global)

**Related files:**
- `app/dashboard/parent/assessment/ParentAssessmentClient.tsx`
- `app/dashboard/parent/assessment/page.tsx`

**Tables:** `AssessmentAge`

---

### 🧪 Test Layer

**Step 4** — `tests/api/tutoring-levels.test.ts`

> Level labels per audience (TC-2).

**Data flow:** lib/tutoring/levels.ts pure rules (global)

**Related files:**
- `lib/tutoring/levels.ts`
- `app/dashboard/parent/assessment/ParentAssessmentClient.tsx`

---

**Step 5** — `tests/tutoring-levels.spec.ts`

> Families see Year levels only; staff see the assessment age too (TC-2).

**Data flow:** browser → /dashboard/parent/assessment, /admin/settings → rendered labels (centre-scoped)

**Related files:**
- `app/dashboard/parent/assessment/page.tsx`
- `lib/tutoring/levels.ts`

---
