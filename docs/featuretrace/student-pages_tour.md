# FeatureTrace Tour: `student-pages`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:student-pages` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/student-pages-views.test.ts`, `tests/api/student-pages.test.ts` |
| Files in chain | 23 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/student/assessment/page.tsx`

> /dashboard/student/assessment: the student's own levels (Year levels only), lesson map and next promotion test.

**Data flow:** auth() → own StudentAgeAssessment rows + the centre's effective lessons (lib/academic/curriculum.ts)

**Related files:**
- `components/student-pages/AssessmentView.tsx`
- `lib/student-home.ts (subjectLevels), lib/student-pages.ts (lessonMap, promotionText)`

---

**Step 2** — `app/dashboard/student/catchups/[id]/StudentCatchUpActions.tsx`

> The student's own catch-up steps: Start working / I've finished it (OVERDUE is set by the nightly job).

**Data flow:** allowedCatchUpMoves(status, student) → PATCH /api/catchups/[id] → router.refresh

**Related files:**
- `components/catchups/transitions.ts, app/dashboard/student/catchups/[id]/page.tsx`

---

**Step 3** — `app/dashboard/student/catchups/[id]/page.tsx`

> /dashboard/student/catchups/[id]: the student's own catch-up in the player frame, around the missed lesson's plan.

**Data flow:** auth() → CatchUpPackage (own, centre-scoped) + StudentSessionEnrollment.planItems for the missed session

**Related files:**
- `components/student-pages/CatchUpPlayerView.tsx, app/dashboard/student/catchups/[id]/StudentCatchUpActions.tsx`

---

**Step 4** — `app/dashboard/student/catchups/page.tsx`

> /dashboard/student/catchups: the student's own catch-ups; ages 9+ see them as "repair your week".

**Data flow:** auth() → studentContext (tier, zone) → CatchUpPackage + AttendanceRecord (own, centre-scoped)

**Related files:**
- `components/student-pages/CatchUpsView.tsx, lib/student-pages.ts, lib/student-home.ts (weeklyRun)`

---

**Step 5** — `app/dashboard/student/goals/GoalActions.tsx`

> R2-7: one goal's actions for its student: done / undo, edit (14+), remove with undo (14+).

**Data flow:** buttons → PATCH / DELETE /api/v1/student-goals/[id] (own goal; the API checks age and dates) → router.refresh (centre-scoped)

**Related files:**
- `components/student-pages/GoalsView.tsx, app/api/v1/student-goals/[id]/route.ts, lib/student-pages.ts (goalFields)`

---

**Step 6** — `app/dashboard/student/goals/NewGoalForm.tsx`

> Ages 14+ set their own goal: text, kind, optional date → POST /api/v1/student-goals → refresh.

**Data flow:** form → POST /api/v1/student-goals (own id; the API refuses under-14s) → router.refresh

**Related files:**
- `components/student-pages/GoalsView.tsx, app/api/v1/student-goals/route.ts`

---

**Step 7** — `app/dashboard/student/goals/page.tsx`

> /dashboard/student/goals: the student's own goals; ages 14+ can add one, younger see tutor-set goals.

**Data flow:** auth() → studentContext (tier, zone) → prisma.studentGoal (own) → goalRows → GoalsView (+ NewGoalForm for 14+)

**Related files:**
- `components/student-pages/GoalsView.tsx, app/dashboard/student/goals/NewGoalForm.tsx, lib/student-pages.ts`

---

**Step 8** — `app/dashboard/student/homework/page.tsx`

> /dashboard/student/homework: the student's own homework, To do / Marked (?status=GRADED).

**Data flow:** auth() → studentContext (tier, zone) → prisma.homeworkAssignment (own, centre-scoped) → homeworkRows → HomeworkView

**Related files:**
- `components/student-pages/HomeworkView.tsx`
- `lib/student-home.ts (homeworkRows), lib/student-pages.ts (homeworkTab, nextExerciseId)`

---

**Step 9** — `app/dashboard/student/sessions/page.tsx`

> /dashboard/student/sessions: the student's own upcoming (by day) and past sessions.

**Data flow:** auth() → studentContext (tier, zone) → prisma.session (own enrolments, centre-scoped) → lib/student-pages → SessionsView

**Related files:**
- `components/student-pages/SessionsView.tsx`
- `lib/student-pages.ts`

---

**Step 10** — `components/student-pages/AssessmentView.tsx`

> My Assessment (template A): per subject, the level's lessons as a path (5–8) or bar (9+) and the next promotion test.

**Data flow:** app/dashboard/student/assessment/page.tsx (own placements, centre curriculum) → AssessmentView (pure, no hooks)

**Related files:**
- `lib/student-home.ts (subjectLevels, pathWindow), lib/student-pages.ts (lessonMap, promotionText)`
- `components/ui/LevelProgress.tsx`

---

**Step 11** — `components/student-pages/CatchUpPlayerView.tsx`

> Catch-up (template E): a player frame around the missed lesson's plan, the tutor's notes and resources.

**Data flow:** app/dashboard/student/catchups/[id]/page.tsx (own package + its session plan) → CatchUpPlayerView (pure; actions passed in)

**Related files:**
- `components/exercises/player/PlayerHeader.tsx, components/exercises/player/parts.tsx (PanelCard, GoalsCard)`
- `components/catchups/transitions.ts (catchUpResources)`

---

**Step 12** — `components/student-pages/CatchUpsView.tsx`

> Catch-ups (template B): "repair your week" for ages 9+ (the weekly run on top), rows by due date.

**Data flow:** app/dashboard/student/catchups/page.tsx (own packages + attendance, centre zone) → CatchUpsView (pure, no hooks)

**Related files:**
- `lib/student-pages.ts (catchUpRows), lib/student-home.ts (weeklyRun), components/student-home/MiddleHome.tsx (same weekly run)`

---

**Step 13** — `components/student-pages/GoalsView.tsx`

> My Goals (template B): goal cards with an achieved meter; ages 14+ add their own, younger see tutor-set goals.

**Data flow:** app/dashboard/student/goals/page.tsx (own goals, centre zone) → GoalsView (pure) + NewGoalForm (14+ only)

**Related files:**
- `lib/student-pages.ts (goalRows, canCreateGoals), app/api/v1/student-goals/route.ts`

---

**Step 14** — `components/student-pages/HomeworkView.tsx`

> Homework (template B): To do / Marked tabs in the URL; rows like the Middle home (progress bar, due chip).

**Data flow:** app/dashboard/student/homework/page.tsx (own homework, centre-scoped) → HomeworkView (pure, no hooks)

**Related files:**
- `lib/student-home.ts (homeworkRows), lib/student-pages.ts (homeworkTab), components/student-home/MiddleHome.tsx`

---

**Step 15** — `components/student-pages/SessionsView.tsx`

> My Sessions (template B): upcoming grouped by day, in-room/online chip, Join only from 5 min before.

**Data flow:** app/dashboard/student/sessions/page.tsx (own enrolments) → SessionsView (pure, no hooks)

**Related files:**
- `lib/student-pages.ts (joinOpen, sessionDays, placeOf, pastAttendance: "Waiting for the centre to confirm", WF-5)`

---

**Step 16** — `components/tutoring/DeviceCheck.tsx`

> Camera and microphone check before an online lesson: live preview + mic level, nothing recorded or sent.

**Data flow:** button → navigator.mediaDevices.getUserMedia (local only) → <video> preview + AnalyserNode level → stopped on Stop/unmount

**Related files:**
- `components/tutoring/StudentWorkspace.tsx`

---

### ⚙️ Service Layer

**Step 17** — `lib/student-context.ts`

> Who the signed-in student is for page layout: age tier (from date of birth) and the centre's zone.

**Data flow:** page → studentContext(user) → User.dateOfBirth (server only) + Center.timezone → { tier, audience, tz }

**Related files:**
- `lib/student-band.ts (studentTier), lib/academic/route-helpers.ts (centreTimezone), lib/student-pages.ts`

---

### 🏛 Domain Layer

**Step 18** — `lib/student-pages.ts`

> Pure shaping for the student list/detail pages (sessions, homework, help, goals, catch-ups, levels).

**Data flow:** app/dashboard/student/*/page.tsx (own rows, centre zone) → these functions → the page's view

**Related files:**
- `lib/student-home.ts (dates in the centre's zone, homework rows, subject levels)`
- `lib/student-band.ts (age tier)`

---

### 🧪 Test Layer

**Step 19** — `tests/api/level-test-wording.test.ts`

> OPS-9: students read the TERMS name (Level Test), never "promotion test".

**Data flow:** student-facing source files → text check; promotionText → wording (global)

**Related files:**
- `lib/curriculum/terms.ts, lib/student-pages.ts, lib/student-home.ts`

---

**Step 20** — `tests/api/student-goals-actions.test.ts`

> R2-7: a student finishes, undoes, edits and removes their own goals; dates from today on.

**Data flow:** tests → goalFields (pure) · POST / PATCH / DELETE /api/v1/student-goals (centre-scoped)

---

**Step 21** — `tests/api/student-goals-tier.test.ts`

> Goals by age: students 14+ set their own goals; younger students' goals are set by staff.

**Related files:**
- `app/api/v1/student-goals/route.ts, lib/student-pages.ts (canCreateGoals)`

---

**Step 22** — `tests/api/student-pages-views.test.ts`

> Student list/detail pages render from their views: one h1, the tier's layout, honest links, no emoji.

**Related files:**
- `components/student-pages/*, components/templates/ListPage.tsx (young audience)`

---

**Step 23** — `tests/api/student-pages.test.ts`

> Pure shaping for the student list/detail pages: sessions by day, join window, homework tabs,

**Related files:**
- `lib/student-pages.ts`

---
