# FeatureTrace Tour: `parent-overview`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:parent-overview` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/parent-dashboard-view.test.ts`, `tests/api/parent-overview.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/parent/ChildPills.tsx`

> In-page child pills (design: 60 px, avatar 42): same cookie as the header switcher.

**Data flow:** click → rememberChild (al_child cookie) → router.refresh() → page.tsx selectedChild()

**Related files:**
- `lib/parent-child.ts`
- `components/shell/ChildSwitcher.tsx`
- `app/dashboard/parent/ParentDashboardView.tsx`

---

**Step 2** — `app/dashboard/parent/ParentDashboardView.tsx`

> Parent dashboard (design: Parent Dashboard): child pills, "How {child} is going" subject cards

**Data flow:** page.tsx (Prisma → lib/parent-overview) → ParentView props → this view

**Related files:**
- `app/dashboard/parent/page.tsx`
- `app/dashboard/parent/ChildPills.tsx`
- `lib/parent-overview.ts`
- `components/parent/ReportAbsenceButton.tsx`

---

**Step 3** — `app/dashboard/parent/page.tsx`

> Parent dashboard for the selected child (header switcher / in-page pills, al_child cookie).

**Data flow:** auth → parent's children → selectedChild(cookie) → Prisma (that child only) + starsForStudent → lib/parent-overview (levelStory, termFigure) + payLabel → ParentDashboardView (centre-scoped)

**Related files:**
- `lib/parent-overview.ts`
- `lib/parent-child.ts`
- `app/dashboard/parent/ParentDashboardView.tsx`
- `app/dashboard/parent/ChildPills.tsx`

---

### 🏛 Domain Layer

**Step 4** — `lib/parent-overview.ts`

> Pure shaping for the parent dashboard: Year-level subject cards, the level-vs-age line by term,

**Data flow:** app/dashboard/parent/page.tsx (Prisma rows) → these helpers → ParentDashboardView props (centre-scoped)

**Related files:**
- `app/dashboard/parent/page.tsx`
- `app/dashboard/parent/ParentDashboardView.tsx`
- `lib/tutoring/levels.ts (levelLabel FAMILY)`

---

### 🧪 Test Layer

**Step 5** — `tests/api/parent-dashboard-view.test.ts`

> The parent dashboard view: one h1, Year levels only, shared notes, payments, no XP/ranks.

**Related files:**
- `app/dashboard/parent/ParentDashboardView.tsx`
- `app/dashboard/parent/ChildPills.tsx`

---

**Step 6** — `tests/api/parent-overview.test.ts`

> Parent dashboard shaping: Year levels only, term line, labels.

**Related files:**
- `lib/parent-overview.ts`
- `app/dashboard/parent/ParentDashboardView.tsx`

---
