# FeatureTrace Tour: `carry-over`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:carry-over` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `SessionOutcome`, `SessionPlanItem`, `StudentSessionEnrollment` |
| Test files | `tests/api/carry-over.test.ts`, `tests/api/session-wrap-up.test.ts`, `tests/api/tutoring-session-plan.test.ts` |
| Files in chain | 5 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/tutoring/PlanEditor.tsx`

> WF-3d: "Carried over from Tue 8 Dec" beside a carried plan item.

**Data flow:** session page props → PATCH /api/academic/plan-items/[id] → router.refresh (centre-scoped)

**Related files:**
- `app/api/academic/plan-items/[id]/route.ts`
- `app/dashboard/tutor/sessions/[id]/page.tsx`

---

### 🔌 Router Layer

**Step 2** — `app/api/academic/sessions/[sessionId]/wrap-up/route.ts`

> WF-3d: saving the wrap-up carries Continue work into the next booked plan (carryAfterWrapUp).

**Data flow:** wrap-up page → POST /api/academic/sessions/[sessionId]/wrap-up → SessionOutcome (replaced) + StudentSessionEnrollment.wrapUpAt/familyNote (centre-scoped)

**Related files:**
- `lib/tutoring/wrap-up.ts`
- `lib/tutoring/wrap-up-load.ts`
- `lib/tutoring/carry-over.ts`
- `lib/tutoring/outcome-progress.ts`
- `lib/tutoring/session-report-db.ts`
- `lib/tutoring/close-settings.ts (wrapUpDays)`
- `app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx`

**Tables:** `SessionOutcome`, `StudentSessionEnrollment`

---

### ⚙️ Service Layer

**Step 3** — `lib/tutoring/carry-over.ts`

> WF-3d: work not finished in a session (outcome Continue) starts the student's next booked plan.

**Data flow:** wrap-up save (carryAfterWrapUp) / session plans generated (generateSessionPlans) → SessionPlanItem copies with

**Related files:**
- `app/api/academic/sessions/[sessionId]/wrap-up/route.ts`
- `lib/tutoring/session-plan.ts`
- `components/tutoring/PlanEditor.tsx`

**Tables:** `SessionPlanItem`

---

**Step 4** — `lib/tutoring/session-plan.ts`

> WF-3d: a new plan starts with the student's waiting Continue work (carryOverInto).

**Data flow:** POST /api/academic/sessions/manage → generateSessionPlans → StudentAgeAssessment + AgeAssessmentLesson → SessionPlanItem (centre-scoped)

**Related files:**
- `lib/tutoring/plan.ts`
- `app/api/academic/sessions/manage/route.ts`
- `lib/tutoring/carry-over.ts`

**Tables:** `SessionPlanItem`

---

### 🧪 Test Layer

**Step 5** — `tests/api/carry-over.test.ts`

> WF-3d: work not finished in a session (outcome Continue) starts the student's next booked plan.

**Data flow:** tests → lib/tutoring/carry-over.ts (mock transaction) (centre-scoped)

**Related files:**
- `lib/tutoring/carry-over.ts`

---
