# FeatureTrace Tour: `homework-assign`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:homework-assign` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/homework-assign.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/homework/new/AssignHomeworkForm.tsx`

> AUD-ui-1: the assign form: tick students (or a whole group), add exercises in order, due day, note; one POST.

**Data flow:** props (server, centre-scoped) → state → POST /api/v1/homework → FormMessage (done or the route's error)

**Related files:**
- `app/dashboard/tutor/homework/new/page.tsx, app/api/v1/homework/route.ts, lib/homework.ts`

---

**Step 2** — `app/dashboard/tutor/homework/new/page.tsx`

> AUD-ui-1: Assign homework (template F): the tutor's students, their groups this fortnight, the exercises the centre may use.

**Data flow:** auth → tutorStudentWhere + Session (own, ±7 days) + usableExerciseWhere (active) → AssignHomeworkForm (centre-scoped)

**Related files:**
- `app/dashboard/tutor/homework/new/AssignHomeworkForm.tsx, app/api/v1/homework/route.ts, lib/homework.ts`

---

**Step 3** — `app/dashboard/tutor/homework/page.tsx`

> AUD-ui-1: Homework (template B): the homework this tutor set; search, status filter, pages; handed-in rows open the marking detail.

**Data flow:** searchParams → parseListParams(TUTOR_HOMEWORK_SPEC) → tutorHomeworkWhere (own, centre-scoped) → table → /dashboard/tutor/homework/[id]

**Related files:**
- `lib/list-specs.ts, app/dashboard/tutor/homework/new/page.tsx, app/dashboard/tutor/homework/[id]/page.tsx`

---

### 🔌 Router Layer

**Step 4** — `app/api/v1/homework/route.ts`

> AUD-ui-1: set homework for the tutor's students (ordered exercises, due day in the centre's zone), audited, students told once.

**Data flow:** AssignHomeworkForm → POST /api/v1/homework → homeworkFields → tutorStudentWhere + usableExerciseWhere → HomeworkAssignment + HomeworkExercise → auditCreate → notifyAll (centre-scoped)

**Related files:**
- `lib/homework.ts, app/dashboard/tutor/homework/new/AssignHomeworkForm.tsx`

---

### 🏛 Domain Layer

**Step 5** — `lib/homework.ts`

> AUD-ui-1: the assign-homework request (students, ordered exercises, due day, note) and its due time.

**Data flow:** POST /api/v1/homework body → homeworkFields (todayKey in the centre's zone) → homeworkDueAt → HomeworkAssignment.dueDate (centre-scoped)

**Related files:**
- `app/api/v1/homework/route.ts`
- `app/dashboard/tutor/homework/new/AssignHomeworkForm.tsx`

---

### 🧪 Test Layer

**Step 6** — `tests/api/homework-assign.test.ts`

> AUD-ui-1: a tutor sets homework (students, ordered exercises, due day in the centre's zone).

**Data flow:** tests → homeworkFields · homeworkDueAt (pure) · POST /api/v1/homework (centre-scoped)

---
