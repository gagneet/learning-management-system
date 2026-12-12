# FeatureTrace Tour: `supervisor-analytics`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:supervisor-analytics` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/supervisor-analytics-view.test.ts`, `tests/api/supervisor-analytics.test.ts` |
| Files in chain | 7 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/supervisor/SupervisorAnalyticsView.tsx`

> Centre overview (design: Supervisor Analytics): period switch, 6 KPIs, progress vs level,

**Data flow:** page.tsx (Prisma → lib/supervisor-analytics) → SupervisorView props → this view

**Related files:**
- `app/dashboard/supervisor/page.tsx`
- `lib/supervisor-analytics.ts`
- `components/charts/StackedBars.tsx`

---

**Step 2** — `app/dashboard/supervisor/page.tsx`

> Centre overview for supervisors, centre admins and finance (finance sees revenue first).

**Data flow:** ?period= → loadSupervisorOverview (lib/supervisor/overview.ts) → SupervisorAnalyticsView

**Related files:**
- `lib/supervisor/overview.ts`
- `app/dashboard/supervisor/SupervisorAnalyticsView.tsx`
- `app/dashboard/supervisor/export/route.ts`

---

### ⚙️ Service Layer

**Step 3** — `lib/supervisor/overview.ts`

> Loads the centre overview (KPIs, progress, revenue, tutors, backlog, risk) for one

**Data flow:** session + period → periodRanges (centre timezone) → Prisma (centre-scoped) → lib/supervisor-analytics → SupervisorView

**Related files:**
- `app/dashboard/supervisor/page.tsx, app/dashboard/supervisor/export/route.ts, lib/supervisor/export.ts`

---

### 🏛 Domain Layer

**Step 4** — `lib/supervisor-analytics.ts`

> Pure shaping for the centre overview: period ranges, KPI deltas, chart rows, backlog, at-risk merge.

**Data flow:** app/dashboard/supervisor/page.tsx (Prisma rows) → these helpers → SupervisorAnalyticsView props (global)

**Related files:**
- `app/dashboard/supervisor/page.tsx`
- `app/dashboard/supervisor/SupervisorAnalyticsView.tsx`
- `components/charts/scale.ts (gapBucket, GAP_BUCKETS)`

---

### 🧪 Test Layer

**Step 5** — `tests/api/supervisor-analytics-view.test.ts`

> The centre overview view: period links, KPI strip, money only when given (D5), tables.

**Related files:**
- `app/dashboard/supervisor/SupervisorAnalyticsView.tsx`
- `lib/supervisor-analytics.ts`

---

**Step 6** — `tests/api/supervisor-analytics.test.ts`

> Centre overview shaping: period ranges, deltas, chart rows, backlog, at-risk.

**Related files:**
- `lib/supervisor-analytics.ts`
- `app/dashboard/supervisor/SupervisorAnalyticsView.tsx`

---

**Step 7** — `tests/api/supervisor-overview-counts.test.ts`

> AUD-performance-5 (P-M7): the overview counts active students and attendance in the

**Data flow:** loadSupervisorOverview (mocked Prisma) → KPIs "Active students" and "Attendance" (centre-scoped)

**Related files:**
- `lib/supervisor/overview.ts, lib/supervisor-analytics.ts`

---
