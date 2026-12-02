# FeatureTrace Tour: `tutor-students`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-students` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/tutor-students.test.ts` |
| Files in chain | 4 |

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

### 🏛 Domain Layer

**Step 3** — `lib/tutor-students.ts`

> My Students rows: school year from age, average level gap across subjects, flags as words.

**Data flow:** tutorStudentWhere (course enrolments + sessions, centre-scoped) → User (dob) + StudentAgeAssessment (current levels) + help / homework / catch-ups / attendance counts → table row

**Related files:**
- `app/dashboard/tutor/students/page.tsx`
- `lib/supervisor-analytics.ts (the same level-gap maths as the centre analytics)`
- `components/tutoring/LevelGapBar.tsx`

---

### 🧪 Test Layer

**Step 4** — `tests/api/tutor-students.test.ts`

> My Students table: school year from age, average level gap, flags as words, the gap bar.

**Related files:**
- `lib/tutor-students.ts, components/tutoring/LevelGapBar.tsx`

---
