# FeatureTrace Tour: `parent-sessions`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:parent-sessions` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/parent-polish.test.ts`, `tests/api/parent-sessions.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/parent/sessions/ParentSessionsView.tsx`

> Parent Sessions page (template B, card rows grouped by day): upcoming with "Absent or late?", past four weeks with attendance.

**Data flow:** page.tsx (Prisma → lib/parent-sessions) → ParentSessionsData props → this view (centre-scoped)

**Related files:**
- `app/dashboard/parent/sessions/page.tsx`
- `lib/parent-sessions.ts`
- `components/parent/ReportAbsenceButton.tsx, components/parent/WithdrawAbsenceButton.tsx`
- `app/dashboard/parent/sessions/[id]/page.tsx (WF-14: each row links to its session page)`

---

**Step 2** — `app/dashboard/parent/sessions/page.tsx`

> Parent Sessions page: the selected child's upcoming sessions (with "Absent or late?") and the past four weeks.

**Data flow:** auth (PARENT) → children → selectedChild(al_child cookie) → that child's enrolments (+ their attendance) → lib/parent-sessions → ParentSessionsView (centre-scoped)

**Related files:**
- `lib/parent-sessions.ts`
- `lib/parent-child.ts`
- `app/dashboard/parent/sessions/ParentSessionsView.tsx`

---

### 🏛 Domain Layer

**Step 3** — `lib/parent-sessions.ts`

> Pure shaping for the parent Sessions page: rows in centre time, place and attendance in words, day groups.

**Data flow:** app/dashboard/parent/sessions/page.tsx (Prisma rows) → sessionRows → groupByDay → ParentSessionsView (centre-scoped)

**Related files:**
- `app/dashboard/parent/sessions/page.tsx`
- `app/dashboard/parent/sessions/ParentSessionsView.tsx`
- `lib/parent-overview.ts (dayLabel, whenLabel)`

---

### 🔧 Config Layer

**Step 4** — `lib/subjects.ts`

> R2-10: one word per tuition subject on every screen ("Maths" for students, parents and staff).

**Data flow:** SUBJECT_LABEL → parent overview / levels, student home, tutor screens, planner (global)

**Related files:**
- `lib/parent-overview.ts (subjectName), lib/student-home.ts, lib/tutoring/my-day.ts, lib/tutor-students.ts`

---

### 🧪 Test Layer

**Step 5** — `tests/api/parent-polish.test.ts`

> R2-10: parent pages tell the truth without a reload (session rows, levels, words, menu).

**Data flow:** tests → sessionRows · ParentSessionsView · completionsAtLevel · subjectName · ticket type words · ParentNav (centre-scoped)

---

**Step 6** — `tests/api/parent-sessions.test.ts`

> Parent Sessions page: the child's upcoming sessions and the past four weeks, grouped by day in centre time.

**Data flow:** enrolment rows → sessionRows → groupByDay in centre time (centre-scoped)

**Related files:**
- `lib/parent-sessions.ts`
- `app/dashboard/parent/sessions/ParentSessionsView.tsx`

---
