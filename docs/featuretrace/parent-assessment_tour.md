# FeatureTrace Tour: `parent-assessment`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:parent-assessment` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/parent-assessment-view.test.ts`, `tests/api/parent-assessment-view.test.ts, tests/tutoring-levels.spec.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/parent/assessment/ParentAssessmentView.tsx`

> Year levels & progress (template C): the selected child, then the dashboard's "How it's going"

**Data flow:** page.tsx (Prisma → levelLabel FAMILY, starsForStudent) → ParentAssessmentData → this view

**Related files:**
- `app/dashboard/parent/assessment/page.tsx`
- `app/dashboard/parent/ParentDashboardView.tsx (the compact card)`
- `lib/parent-overview.ts`

---

**Step 2** — `app/dashboard/parent/assessment/page.tsx`

> Year levels & progress for the selected child: converts every level to a Year level on the server.

**Data flow:** auth (PARENT) → children → selectedChild(al_child cookie) → placements (levelLabel FAMILY) + starsForStudent → levelStory → ParentAssessmentView (centre-scoped)

**Related files:**
- `lib/tutoring/levels.ts`
- `lib/parent-overview.ts`
- `lib/rewards/load.ts`
- `app/dashboard/parent/assessment/ParentAssessmentView.tsx`

---

### 🧪 Test Layer

**Step 3** — `tests/api/parent-assessment-view.test.ts`

> Year levels & progress (template C): one h1 (the child), per-subject cards, stars, never XP or ranks.

**Related files:**
- `app/dashboard/parent/assessment/ParentAssessmentView.tsx`

---
