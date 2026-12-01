# FeatureTrace Tour: `tutoring-plan`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutoring-plan` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `Session`, `SessionPlanItem`, `StudentSessionEnrollment` |
| Test files | `tests/api/tutoring-plan-routes.test.ts`, `tests/api/tutoring-plan-routes.test.ts, tests/api/tutoring-capacity-routes.test.ts`, `tests/api/tutoring-plan.test.ts`, `tests/api/tutoring-session-plan.test.ts` |
| Files in chain | 13 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/planner/SessionPlannerClient.tsx`

> Planner screen: calendar of the tutor's sessions and the plan-a-session form.

**Data flow:** planner page props → CalendarView / PlanSessionForm → POST /api/academic/sessions/manage (centre-scoped)

**Related files:**
- `app/dashboard/tutor/planner/page.tsx`
- `components/tutoring/PlanSessionForm.tsx`

---

**Step 2** — `app/dashboard/tutor/planner/page.tsx`

> Tutor planner: month calendar plus the "plan a session" form with each student's level.

**Data flow:** auth() → prisma (own sessions this month, centre students + placements, centre settings) → SessionPlannerClient (centre-scoped)

**Related files:**
- `app/dashboard/tutor/planner/SessionPlannerClient.tsx`
- `components/tutoring/PlanSessionForm.tsx`
- `app/api/academic/sessions/manage/route.ts`

---

**Step 3** — `app/dashboard/tutor/sessions/[id]/page.tsx`

> Tutor's session page: details, every student's plan (PlanEditor) and attendance.

**Data flow:** auth() → prisma.session (own, with enrolments + planItems) → PlanEditor (centre-scoped)

**Related files:**
- `components/tutoring/PlanEditor.tsx`
- `lib/tutoring/levels.ts`

---

**Step 4** — `components/tutoring/PlanEditor.tsx`

> Each student's plan for a session; the tutor reorders, retitles, re-times, skips or marks items.

**Data flow:** session page props → PATCH /api/academic/plan-items/[id] → router.refresh (centre-scoped)

**Related files:**
- `app/api/academic/plan-items/[id]/route.ts`
- `app/dashboard/tutor/sessions/[id]/page.tsx`

---

**Step 5** — `components/tutoring/PlanSessionForm.tsx`

> Tutor's "plan a session" form: when, how long, where, which students and which subject each.

**Data flow:** this form → POST /api/academic/sessions/manage (startLocal in centre time) → session plan page (centre-scoped)

**Related files:**
- `app/api/academic/sessions/manage/route.ts`
- `app/dashboard/tutor/planner/page.tsx`
- `components/tutoring/GroupSizeWarning.tsx`

---

### 🔌 Router Layer

**Step 6** — `app/api/academic/plan-items/[id]/route.ts`

> Change one plan item: students start/finish their own work; the tutor edits, reorders, skips.

**Data flow:** student workspace / tutor console → PATCH /api/academic/plan-items/[id] → SessionPlanItem + recordWork + audit (centre-scoped)

**Related files:**
- `lib/tutoring/plan.ts`
- `lib/tutoring/work-record.ts`

**Tables:** `SessionPlanItem`

---

**Step 7** — `app/api/academic/sessions/manage/route.ts`

> Create a tutoring session: students, group size, and every student's plan in one transaction.

**Data flow:** tutor planner → POST /api/academic/sessions/manage → effectiveCapacity → Session + StudentSessionEnrollment + generateSessionPlans (centre-scoped)

**Related files:**
- `lib/tutoring/capacity.ts`
- `lib/tutoring/session-plan.ts`
- `app/dashboard/tutor/planner/SessionPlannerClient.tsx`

**Tables:** `Session`, `StudentSessionEnrollment`, `SessionPlanItem`

---

### ⚙️ Service Layer

**Step 8** — `lib/tutoring/session-plan.ts`

> Generates every enrolled student's plan from their level placement and centre curriculum.

**Data flow:** POST /api/academic/sessions/manage → generateSessionPlans → StudentAgeAssessment + AgeAssessmentLesson → SessionPlanItem (centre-scoped)

**Related files:**
- `lib/tutoring/plan.ts`
- `app/api/academic/sessions/manage/route.ts`

**Tables:** `SessionPlanItem`

---

### 🏛 Domain Layer

**Step 9** — `lib/tutoring/plan.ts`

> Rules for a student's session plan: blocks, tutor-led staggering, status transitions.

**Data flow:** sessions/manage + plan-items routes → plan rules → SessionPlanItem (global)

**Related files:**
- `lib/tutoring/session-plan.ts`
- `app/api/academic/plan-items/[id]/route.ts`

---

### 🧪 Test Layer

**Step 10** — `tests/api/tutoring-plan-routes.test.ts`

> TC-5 routes: session create generates plans; plan items change with role rules, work record and audit.

**Data flow:** tests → POST sessions/manage, PATCH plan-items/[id] → SessionPlanItem, ActivityLog, AuditLog (centre-scoped)

**Related files:**
- `app/api/academic/plan-items/[id]/route.ts`
- `app/api/academic/sessions/manage/route.ts`
- `lib/tutoring/session-plan.ts`

---

**Step 11** — `tests/api/tutoring-plan.test.ts`

> TC-5 rules: per-student plan generation, tutor-led staggering, item transitions.

**Data flow:** tests → lib/tutoring/plan.ts (global)

**Related files:**
- `lib/tutoring/plan.ts`
- `lib/tutoring/session-plan.ts`

---

**Step 12** — `tests/api/tutoring-session-plan.test.ts`

> TC-5 service: plans are generated from each student's placement and centre curriculum.

**Data flow:** tests → generateSessionPlans → StudentAgeAssessment, AgeAssessmentLesson → SessionPlanItem (centre-scoped)

**Related files:**
- `lib/tutoring/session-plan.ts`
- `lib/tutoring/plan.ts`

---

**Step 13** — `tests/tutoring-plan.spec.ts`

> E2E: a tutor plans a session for two students and adjusts the generated plans.

**Data flow:** tutor browser → planner → POST sessions/manage → session page PlanEditor → PATCH plan-items (centre-scoped)

**Related files:**
- `components/tutoring/PlanSessionForm.tsx`
- `components/tutoring/PlanEditor.tsx`

---
