# FeatureTrace Tour: `tutoring-levels`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutoring-levels` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `AssessmentAge` |
| Test files | `tests/api/tutoring-levels.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🏛 Domain Layer

**Step 1** — `lib/tutoring/levels.ts`

> Owner of level labels: Year level for families, assessment age + Year level for staff.

**Data flow:** AssessmentAge {displayLabel, australianYear} + session role → levelLabel (global)

**Related files:**
- `app/dashboard/parent/assessment/ParentAssessmentView.tsx`
- `app/dashboard/parent/assessment/page.tsx`

**Tables:** `AssessmentAge`

---

### 🧪 Test Layer

**Step 2** — `tests/api/tutoring-levels.test.ts`

> Level labels per audience (TC-2).

**Data flow:** lib/tutoring/levels.ts pure rules (global)

**Related files:**
- `lib/tutoring/levels.ts`
- `app/dashboard/parent/assessment/ParentAssessmentView.tsx`

---

**Step 3** — `tests/tutoring-levels.spec.ts`

> Families see Year levels only; staff see the assessment age too (TC-2).

**Data flow:** browser → /dashboard/parent/assessment, /admin/settings → rendered labels (centre-scoped)

**Related files:**
- `app/dashboard/parent/assessment/page.tsx`
- `lib/tutoring/levels.ts`

---
