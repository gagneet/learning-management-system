# FeatureTrace Tour: `outcome-progress`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:outcome-progress` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `SessionOutcome`, `StudentSessionEnrollment` |
| Test files | `tests/api/outcome-progress.test.ts`, `tests/api/session-wrap-up.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/api/academic/sessions/[sessionId]/wrap-up/route.ts`

> WF-3e: saving the wrap-up applies Advance (next lesson, next plan re-pointed).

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

**Step 2** — `lib/tutoring/outcome-progress.ts`

> WF-3e: the wrap-up outcome drives the next plan. Advance completes the lesson, moves the

**Data flow:** wrap-up save → applyAdvances → AgeLessonCompletion (COMPLETED, sessionId) + StudentAgeAssessment.currentLessonNumber

**Related files:**
- `app/api/academic/sessions/[sessionId]/wrap-up/route.ts`
- `lib/academic/lesson-progress.ts`
- `lib/tutoring/carry-over.ts`
- `lib/tutoring/session-plan.ts`

---

### 🧪 Test Layer

**Step 3** — `tests/api/outcome-progress.test.ts`

> WF-3e: the wrap-up outcome drives the next plan; first-try accuracy beside the final score.

**Data flow:** tests → lib/tutoring/outcome-progress.ts (mock transaction), firstTryPercent, POST /api/v1/exercises/[id]/check (centre-scoped)

**Related files:**
- `lib/tutoring/outcome-progress.ts`
- `lib/tutoring/wrap-up.ts`
- `app/api/v1/exercises/[id]/check/route.ts`

---
