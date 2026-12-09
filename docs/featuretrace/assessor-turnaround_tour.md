# FeatureTrace Tour: `assessor-turnaround`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:assessor-turnaround` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/p7-admin-pages.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/dashboard/assessor/turnaround/page.tsx`

> My turnaround (template G): median hand-in → release hours and 48 h SLA breaches, mine and the centre's.

**Data flow:** auth() → MARKING_QUEUE_VIEW → loadReleasedMarks + loadQueue (viewer's items, the same count as the queue page) (centre-scoped) → turnaroundSummary → AnalyticsPage

**Related files:**
- `lib/marking/turnaround.ts, lib/marking/load.ts, components/charts/LineChart.tsx, components/charts/BarChart.tsx`

---

### 🏛 Domain Layer

**Step 2** — `lib/marking/load.ts`

> Released marks for the centre over the last 8 weeks (turnaroundSummary shapes them).

---

**Step 3** — `lib/marking/turnaround.ts`

> Marking turnaround: median hours from hand-in to release and 48 h SLA breaches, centre and mine, by week.

**Data flow:** WorkMark (RELEASED, last 8 weeks) → turnaroundSummary → app/dashboard/assessor/turnaround/page.tsx (template G)

**Related files:**
- `lib/marking/queue.ts (SLA_HOURS, median), lib/marking/load.ts (loadReleasedMarks)`

---
