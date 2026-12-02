# FeatureTrace Tour: `assessment-analytics`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:assessment-analytics` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/assessment-analytics.test.ts`, `tests/api/assessment-analytics.test.ts, tests/assessment-phase3-ui.spec.ts`, `tests/api/assessment-analytics.test.ts, tests/assessment-phase5-6.spec.ts`, `tests/api/assessment-analytics.test.ts, tests/assessment-phase7-8.spec.ts` |
| Files in chain | 7 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/supervisor/assessment-analytics/AssessmentAnalyticsView.tsx`

> Assessment Analytics view (template G): KPI strip, progress vs level by year group, subject and

**Data flow:** page.tsx → AnalyticsData → AnalyticsPage / KpiStrip / StackedBars / DataTable

**Related files:**
- `app/dashboard/supervisor/assessment-analytics/page.tsx`
- `components/templates/AnalyticsPage.tsx`

---

**Step 2** — `app/dashboard/supervisor/assessment-analytics/page.tsx`

> Assessment Analytics (template G): placement KPIs, progress vs level by year group, subject

**Data flow:** auth → Prisma (placements, promotion attempts, history; centre-scoped) → progressByYear / progressByGroup → AssessmentAnalyticsView

**Related files:**
- `lib/supervisor/assessment-analytics.ts`
- `lib/supervisor-analytics.ts`
- `app/dashboard/supervisor/assessment-analytics/AssessmentAnalyticsView.tsx`

---

**Step 3** — `app/dashboard/supervisor/assessment-kpis/page.tsx`

> Assessment KPIs (template G): KPI strip, weekly trend lines (lessons marked, level tests),

**Data flow:** auth → Prisma (placements, completions, promotion attempts; centre-scoped) → weeklyCounts → AnalyticsPage / LineChart / BarChart

**Related files:**
- `lib/supervisor/assessment-analytics.ts, app/api/v1/assessment-export/route.ts, components/templates/AnalyticsPage.tsx`

---

**Step 4** — `app/dashboard/supervisor/class-assessment/[classId]/page.tsx`

> Class detail (template C): the class header, the students' level-vs-age gap chart (as on

**Data flow:** auth → ClassCohort (centre-checked) + members' placements → studentGap → DivergingBars + DataTable

**Related files:**
- `lib/supervisor/assessment-analytics.ts, app/dashboard/tutor/my-day/MyDayView.tsx (the same chart),`
- `app/dashboard/supervisor/class-assessment/page.tsx`

---

**Step 5** — `app/dashboard/supervisor/class-assessment/page.tsx`

> Class Assessment (template G): each active class with its students' level-gap distribution,

**Data flow:** auth → active ClassCohorts (centre) + members' placements → studentGap → gapCounts → StackedBars + DataTable

**Related files:**
- `lib/supervisor/assessment-analytics.ts, app/dashboard/supervisor/class-assessment/[classId]/page.tsx`

---

### 🏛 Domain Layer

**Step 6** — `lib/supervisor/assessment-analytics.ts`

> Progress vs level grouped by subject or tutor (each placement counts once), for template G charts.

**Related files:**
- `lib/supervisor-analytics.ts (progressByYear: the per-student, per-year version)`
- `app/dashboard/supervisor/assessment-analytics/page.tsx`

---

### 🧪 Test Layer

**Step 7** — `tests/api/assessment-analytics.test.ts`

> Progress vs level grouped by subject or tutor (placement level), for template G charts.

**Related files:**
- `lib/supervisor/assessment-analytics.ts`

---
