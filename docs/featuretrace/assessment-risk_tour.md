# FeatureTrace Tour: `assessment-risk`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:assessment-risk` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/supervisor-risk.test.ts`, `tests/api/supervisor-risk.test.ts, tests/ux-lists.spec.ts, tests/assessment-phase7-8.spec.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/supervisor/assessment-risk/AssessmentRiskClient.tsx`

> The full at-risk table (template B): kind tabs in the URL (?show=, UX-7c), one row per student with

**Data flow:** page.tsx (loadRisk → mergeRiskKinds) → rows → filterRisk(show) → table

**Related files:**
- `lib/supervisor/risk.ts`
- `app/dashboard/supervisor/SupervisorAnalyticsView.tsx (the overview's top-5 card)`

---

**Step 2** — `app/dashboard/supervisor/assessment-risk/page.tsx`

> Students at risk (template B): every flagged student, not just the overview's top 5, with an owner.

**Data flow:** auth → loadRisk(centre) → mergeRiskKinds → attendanceWeeks (holiday weeks, R2-4)/expectedSchoolYear → AssessmentRiskClient

**Related files:**
- `lib/supervisor/risk.ts`
- `app/dashboard/supervisor/assessment-risk/AssessmentRiskClient.tsx`

---

### 🏛 Domain Layer

**Step 3** — `lib/supervisor/risk.ts`

> Students at risk: the centre overview's risk signals, kept with their kind so the full page can filter

**Data flow:** Prisma (placements, lesson completions, attendance, catch-ups) → KindedSignal[] → mergeRiskKinds → assessment-risk page

**Related files:**
- `app/dashboard/supervisor/assessment-risk/page.tsx`
- `app/dashboard/supervisor/page.tsx (the overview's top-5 card computes the same signals)`
- `lib/supervisor-analytics.ts (mergeRisk, attendanceWeeks)`

---

### 🧪 Test Layer

**Step 4** — `tests/api/supervisor-risk.test.ts`

> Students at risk: signals merged per student, with the kinds kept for the URL tabs.

**Related files:**
- `lib/supervisor/risk.ts`

---
