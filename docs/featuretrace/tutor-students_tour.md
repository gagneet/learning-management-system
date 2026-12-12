# FeatureTrace Tour: `tutor-students`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-students` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/tutor-student-access.test.ts, tests/api/tutor-student-scope.test.ts, tests/api/student-read-owner.test.ts`, `tests/api/tutor-students.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/students/page.tsx`

> My Students (template B): server-side search, course filter, sort and pages; a table of year, levels, level gap, last session, flags.

**Data flow:** searchParams → parseListParams(TUTOR_STUDENTS_SPEC) → User (tutorStudentWhere: this tutor's courses or sessions, centre-scoped) + placements, last session, open items → DataTable

**Related files:**
- `lib/list-specs.ts, components/list/ListToolbar.tsx`
- `lib/tutor-students.ts`
- `components/tutoring/LevelGapBar.tsx`

---

**Step 2** — `components/tutoring/LevelGapBar.tsx`

> A small diverging bar: average level minus age, red ≤ −1, orange < 0, green ≥ 0, with the signed value.

**Related files:**
- `components/charts/scale.ts (diverging, gapTone, signed), components/charts/DivergingBars.tsx`

---

### ⚙️ Service Layer

**Step 3** — `lib/tutor-student-access.ts`

> Server check: is this one of the tutor's students (the same list as My Students)?

**Data flow:** tutorId + centreId + studentId → prisma.user.count(tutorStudentWhere ∧ id);

**Related files:**
- `lib/tutor-students.ts (tutorStudentWhere)`
- `app/api/academic/centre-settings/tutor-student-scope/route.ts, components/TutorStudentScopeForm.tsx`
- `app/dashboard/tutor/students/[studentId]/page.tsx`

---

### 🏛 Domain Layer

**Step 4** — `lib/tutor-students.ts`

> My Students rows: school year (recorded, else from date of birth), average level gap across subjects, flags as words.

**Data flow:** tutorStudentWhere (course enrolments + sessions, centre-scoped) → User (dob) + StudentAgeAssessment (current levels) + help / homework / catch-ups / attendance counts → table row

**Related files:**
- `app/dashboard/tutor/students/page.tsx`
- `lib/supervisor-analytics.ts (the same level-gap maths as the centre analytics)`
- `components/tutoring/LevelGapBar.tsx`

---

### 🧪 Test Layer

**Step 5** — `tests/api/tutor-student-access.test.ts`

> A tutor may open the profile of any student My Students lists (courses or sessions), and no other.

**Data flow:** tests → isTutorsStudent → prisma.user.count(tutorStudentWhere ∧ id) (centre-scoped)

**Related files:**
- `lib/tutor-student-access.ts`
- `app/dashboard/tutor/students/[studentId]/page.tsx`

---

**Step 6** — `tests/api/tutor-students.test.ts`

> My Students table: school year from age, average level gap, flags as words, the gap bar.

**Related files:**
- `lib/tutor-students.ts, components/tutoring/LevelGapBar.tsx`

---
