# FeatureTrace Tour: `tutor-session-views`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-session-views` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/tutor-session-views.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/tutoring/SessionListParts.tsx`

> Session presentation shared by the tutor's sessions list, calendar and session page:

**Data flow:** sessions pages (Session rows, centre timezone) → these parts (no I/O)

**Related files:**
- `app/dashboard/tutor/sessions/page.tsx`
- `app/dashboard/tutor/sessions/[id]/page.tsx`
- `lib/tutoring/session-views.ts`
- `lib/tutoring/my-day.ts (sessionMode)`

---

### 🏛 Domain Layer

**Step 2** — `lib/tutoring/session-views.ts`

> Pure shaping for the tutor planner, sessions calendar and session page.

**Data flow:** planner / sessions / session pages → these helpers → presentation (global)

**Related files:**
- `lib/tutoring/plan.ts (buildStudentPlan — the same rules the server uses to create plans)`
- `lib/tutoring/console.ts (studentLocation, groupByLocation)`
- `app/dashboard/tutor/planner/SessionPlannerClient.tsx`
- `app/dashboard/tutor/sessions/page.tsx`
- `app/dashboard/tutor/sessions/[id]/page.tsx`

---

### 🧪 Test Layer

**Step 3** — `tests/api/tutor-session-views.test.ts`

> Planner preview lanes, the sessions month grid, roster split and seat wording.

**Data flow:** tests → lib/tutoring/session-views.ts (global)

**Related files:**
- `lib/tutoring/session-views.ts`
- `lib/tutoring/plan.ts`
- `lib/tutoring/console.ts`

---
