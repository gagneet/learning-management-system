# FeatureTrace Tour: `exercise-ownership`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:exercise-ownership` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/exercise-ownership.test.ts`, `tests/api/homework-assign.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/student/exercises/[id]/page.tsx`

> Student exercise player page; 404 unless the student's centre may use the exercise.

**Data flow:** student → /dashboard/student/exercises/[id] → canUseExercise → ExercisePlayer (centre-scoped)

**Related files:**
- `lib/exercises.ts`

---

### 🔌 Router Layer

**Step 2** — `app/api/v1/exercises/[id]/route.ts`

> Exercise details, only for centres allowed to use the exercise; answer keys stripped for students/parents.

**Data flow:** GET /api/v1/exercises/[id] → canUseExercise → publicQuestions (centre-scoped)

**Related files:**
- `lib/exercises.ts`

---

**Step 3** — `app/api/v1/homework/route.ts`

> Homework list/assign; assigned exercises must be usable by the centre (course optional).

**Data flow:** tutor → POST /api/v1/homework → usableExerciseWhere → HomeworkAssignment (centre-scoped)

**Related files:**
- `lib/exercises.ts`
- `lib/homework.ts, app/dashboard/tutor/homework/new/AssignHomeworkForm.tsx`

---

**Step 4** — `app/api/v1/lessons/[lessonId]/route.ts`

> Edit a level lesson, including which exercises belong to it (validated by exerciseLinkError).

**Data flow:** admin → PATCH /api/v1/lessons/[id] → setLessonExercises → Exercise.ageLessonId (centre-scoped)

**Related files:**
- `lib/exercises.ts`

---

### ⚙️ Service Layer

**Step 5** — `lib/exercises.ts`

> Which centre owns an exercise, and who may use it.

**Data flow:** exercise routes/pages → EXERCISE_OWNER_SELECT → canUseExercise (centre-scoped)

**Related files:**
- `app/api/v1/exercises/[id]/route.ts`
- `app/dashboard/student/exercises/[id]/page.tsx`
- `app/api/v1/homework/route.ts`
- `app/api/v1/lessons/[lessonId]/route.ts`

---

### 🧪 Test Layer

**Step 6** — `tests/api/exercise-ownership.test.ts`

> Who may use an exercise: course add-on centre, centre level lesson, or platform curriculum.

**Data flow:** tests → lib/exercises.ts canUseExercise/exerciseOwnerCentre (centre-scoped)

**Related files:**
- `lib/exercises.ts`
- `app/api/v1/exercises/[id]/route.ts`

---
