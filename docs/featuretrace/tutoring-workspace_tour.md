# FeatureTrace Tour: `tutoring-workspace`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutoring-workspace` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/tutoring-workspace.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/student/session/[sessionId]/page.tsx`

> "My session" (template E): the signed-in student's own plan; any other enrolment is a 404.

**Data flow:** auth() → loadStudentWorkspace(own enrolment only) + studentContext (tier) → StudentWorkspace (centre-scoped)

**Related files:**
- `lib/tutoring/workspace.ts`
- `components/tutoring/StudentWorkspace.tsx`
- `lib/student-context.ts`

---

**Step 2** — `components/tutoring/StudentWorkspace.tsx`

> The student's own session screen (template E): what to do now, "Stuck?", today's plan, join + device check.

**Data flow:** page props → PATCH /api/academic/plan-items/[id], POST /api/v1/help-requests → router.refresh (centre-scoped)

**Related files:**
- `lib/tutoring/workspace.ts`
- `app/dashboard/student/session/[sessionId]/page.tsx`
- `app/api/academic/plan-items/[id]/route.ts`
- `components/tutoring/DeviceCheck.tsx`
- `app/dashboard/student/lessons/[lessonId]/page.tsx (LP-3: "Learn the lesson")`

---

### ⚙️ Service Layer

**Step 3** — `lib/tutoring/workspace.ts`

> Loads one student's own session: their plan, the item to work on now, open help request.

**Data flow:** /dashboard/student/session/[sessionId] → loadStudentWorkspace → StudentSessionEnrollment + SessionPlanItem + own AttendanceRecord (centre-scoped)

**Related files:**
- `app/dashboard/student/session/[sessionId]/page.tsx`
- `components/tutoring/StudentWorkspace.tsx`
- `lib/tutoring/plan.ts`
- `lib/tutoring/plan-item.ts (currentPlanItem; client code imports it from there, never from here)`

---

### 🏛 Domain Layer

**Step 4** — `lib/tutoring/plan-item.ts`

> AUD-performance-1 (P-M1): the plan's "now" item, pure and import-free so client code can use it.

**Data flow:** a session plan's items (already loaded, centre-scoped) → currentPlanItem → console checklist, student home, video tiles

**Related files:**
- `lib/tutoring/workspace.ts (server loader; keeps lessonPlanOf and the curriculum out of the browser)`
- `tests/api/client-boundary.test.ts (no client file reaches the Skill Map data)`

---

### 🧪 Test Layer

**Step 5** — `tests/api/tutoring-workspace.test.ts`

> TC-6: a student sees only their own session plan, with the item to work on now.

**Data flow:** tests → lib/tutoring/workspace.ts (centre-scoped)

**Related files:**
- `lib/tutoring/workspace.ts`
- `app/dashboard/student/session/[sessionId]/page.tsx`

---

**Step 6** — `tests/tutoring-workspace.spec.ts`

> E2E: a student works through their own plan, asks for help, and can't open another's.

**Data flow:** student browser → /dashboard/student/session/[sessionId] → plan-items PATCH, help-requests POST (centre-scoped)

**Related files:**
- `components/tutoring/StudentWorkspace.tsx`
- `app/dashboard/student/session/[sessionId]/page.tsx`

---
