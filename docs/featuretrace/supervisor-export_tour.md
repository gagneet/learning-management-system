# FeatureTrace Tour: `supervisor-export`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:supervisor-export` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/supervisor-export.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/api/v1/supervisor-overview/export/route.ts`

> GET the centre overview as CSV for ?period= (week | term | year).

**Data flow:** session → OVERVIEW_ROLES → loadSupervisorOverview (centre-scoped, D5 money rules) → overviewCsv → download (centre-scoped)

**Related files:**
- `lib/supervisor/overview.ts, lib/supervisor/export.ts, app/dashboard/supervisor/SupervisorAnalyticsView.tsx`

---

### ⚙️ Service Layer

**Step 2** — `lib/supervisor/export.ts`

> "Export report": the centre overview as a CSV, section by section, as the screen shows it.

**Data flow:** SupervisorView (lib/supervisor/overview.ts) → overviewCsv → GET /api/v1/supervisor-overview/export (centre-scoped)

**Related files:**
- `app/dashboard/supervisor/SupervisorAnalyticsView.tsx`

---

### 🧪 Test Layer

**Step 3** — `tests/api/supervisor-export.test.ts`

> "Export report" on the centre overview: a CSV of what the screen shows, under the same rules.

**Data flow:** GET export (mocked Prisma/auth) → loadSupervisorOverview → overviewCsv → CSV sections, D5 money rule, formula guard (centre-scoped)

**Related files:**
- `lib/supervisor/export.ts, app/api/v1/supervisor-overview/export/route.ts, lib/supervisor/overview.ts`

---
