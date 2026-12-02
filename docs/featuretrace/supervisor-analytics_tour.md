# FeatureTrace Tour: `supervisor-analytics`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:supervisor-analytics` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/supervisor-analytics-view.test.ts`, `tests/api/supervisor-analytics.test.ts` |
| Files in chain | 5 |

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

**Data flow:** ?period= → periodRanges (centre timezone) → Prisma (centre-scoped) → lib/supervisor-analytics → SupervisorAnalyticsView

**Related files:**
- `lib/supervisor-analytics.ts`
- `app/dashboard/supervisor/SupervisorAnalyticsView.tsx`
- `app/dashboard/supervisor/assessment-risk/page.tsx`

---

### 🏛 Domain Layer

**Step 3** — `lib/supervisor-analytics.ts`

> Pure shaping for the centre overview: period ranges, KPI deltas, chart rows, backlog, at-risk merge.

**Data flow:** app/dashboard/supervisor/page.tsx (Prisma rows) → these helpers → SupervisorAnalyticsView props (global)

**Related files:**
- `app/dashboard/supervisor/page.tsx`
- `app/dashboard/supervisor/SupervisorAnalyticsView.tsx`
- `components/charts/scale.ts (gapBucket, GAP_BUCKETS)`

---

### 🧪 Test Layer

**Step 4** — `tests/api/supervisor-analytics-view.test.ts`

> The centre overview view: period links, KPI strip, money only when given (D5), tables.

**Related files:**
- `app/dashboard/supervisor/SupervisorAnalyticsView.tsx`
- `lib/supervisor-analytics.ts`

---

**Step 5** — `tests/api/supervisor-analytics.test.ts`

> Centre overview shaping: period ranges, deltas, chart rows, backlog, at-risk.

**Related files:**
- `lib/supervisor-analytics.ts`
- `app/dashboard/supervisor/SupervisorAnalyticsView.tsx`

---
