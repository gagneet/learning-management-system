# FeatureTrace Tour: `booking-conflicts`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:booking-conflicts` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `Session`, `SessionPlanItem`, `StudentSessionEnrollment` |
| Test files | `tests/api/booking-conflicts.test.ts`, `tests/api/booking-conflicts.test.ts, tests/api/session-end.test.ts`, `tests/api/tutoring-capacity-routes.test.ts, tests/api/booking-conflicts.test.ts`, `tests/api/tutoring-plan-routes.test.ts, tests/api/tutoring-capacity-routes.test.ts, tests/api/booking-conflicts.test.ts` |
| Files in chain | 7 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/planner/page.tsx`

> The planner gets each student's sessions for the next 12 weeks, so the picker can mark who is busy.

**Data flow:** auth() → prisma (centre students + ACTIVE placements, their current level lessons + exercises, centre settings, each student's sessions

**Related files:**
- `app/dashboard/tutor/planner/SessionPlannerClient.tsx`
- `components/tutoring/PlanSessionForm.tsx`
- `lib/tutoring/session-views.ts`
- `app/api/academic/sessions/manage/route.ts`
- `lib/tutoring/booking-conflicts.ts`

---

**Step 2** — `components/tutoring/PlanSessionForm.tsx`

> The picker marks a student who is busy at the chosen time; booking them anyway needs a tick

**Data flow:** this form → POST /api/academic/sessions/manage (startLocal in centre time) → session plan page (centre-scoped)

**Related files:**
- `app/api/academic/sessions/manage/route.ts`
- `app/dashboard/tutor/planner/page.tsx`
- `components/tutoring/GroupSizeWarning.tsx`
- `lib/tutoring/session-views.ts (previewPlans / planLanes — same rules as the server)`
- `lib/tutoring/booking-conflicts.ts (overlaps — same rule as the server)`

---

### 🔌 Router Layer

**Step 3** — `app/api/academic/sessions/[sessionId]/route.ts`

> Moving a session (PUT with a new start or end): a tutor or room overlap blocks (409); a

**Data flow:** PUT /api/academic/sessions/[sessionId] → findConflicts (the session's tutor, room and students) → Session (centre-scoped)

**Related files:**
- `lib/tutoring/booking-conflicts.ts`

---

**Step 4** — `app/api/academic/sessions/[sessionId]/students/route.ts`

> Adding a student: a student already in an overlapping session needs allowOverlap (409 otherwise).

**Data flow:** tutor/admin UI → POST /api/academic/sessions/[sessionId]/students → findConflicts (WF-10) → reserveSessionSeats → StudentSessionEnrollment (centre-scoped)

**Related files:**
- `lib/tutoring/session-capacity.ts`
- `lib/tutoring/booking-conflicts.ts`
- `lib/tutoring/capacity.ts`

**Tables:** `StudentSessionEnrollment`

---

**Step 5** — `app/api/academic/sessions/manage/route.ts`

> Creating a session: a tutor or room overlap blocks (409); a student overlap needs allowOverlap.

**Data flow:** tutor planner → POST /api/academic/sessions/manage → effectiveCapacity → findConflicts (WF-10) → Session + StudentSessionEnrollment + generateSessionPlans (centre-scoped)

**Related files:**
- `lib/tutoring/capacity.ts`
- `lib/tutoring/booking-conflicts.ts`
- `lib/tutoring/session-plan.ts`
- `app/dashboard/tutor/planner/SessionPlannerClient.tsx`

**Tables:** `Session`, `StudentSessionEnrollment`, `SessionPlanItem`

---

### 🏛 Domain Layer

**Step 6** — `lib/tutoring/booking-conflicts.ts`

> WF-10: nobody is booked into two sessions at once. A tutor or room overlap blocks; a

**Data flow:** session create / move / add-a-student routes → findConflicts (one centre-scoped query) → conflictsWith (pure)

**Related files:**
- `lib/tutoring/my-day.ts (sessionEnd)`
- `app/api/academic/sessions/manage/route.ts`
- `app/api/academic/sessions/[sessionId]/route.ts`
- `app/api/academic/sessions/[sessionId]/students/route.ts`
- `components/tutoring/PlanSessionForm.tsx`
- `prisma/seed-demo-term.ts`

---

### 🧪 Test Layer

**Step 7** — `tests/api/booking-conflicts.test.ts`

> WF-10: a tutor or room is never double-booked; a student double-booking needs a tick.

**Data flow:** tests → findConflicts / conflictsWith (pure) → POST sessions/manage, PUT sessions/[sessionId],

**Related files:**
- `lib/tutoring/booking-conflicts.ts`
- `app/api/academic/sessions/manage/route.ts`
- `app/api/academic/sessions/[sessionId]/route.ts`
- `app/api/academic/sessions/[sessionId]/students/route.ts`
- `prisma/seed-demo-term.ts`

---
