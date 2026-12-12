# FeatureTrace Tour: `tutoring-work-record`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutoring-work-record` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `ActivityLog`, `ExerciseAttempt`, `HelpRequest`, `TutorNote` |
| Test files | `tests/api/tutor-student-scope.test.ts`, `tests/api/tutoring-work-record.test.ts` |
| Files in chain | 7 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/api/academic/help-requests/route.ts`

> Students raise help requests in a live session; each one is added to the work record.

**Data flow:** student help page → POST /api/academic/help-requests → raiseHelpRequest → HelpRequest + recordWork(HELP_REQUESTED) + notify (centre-scoped)

**Related files:**
- `lib/tutoring/work-record.ts`
- `lib/help-requests-db.ts (NOT-10: raiseHelpRequest, shared with the seed)`
- `lib/help-requests.ts (HELP_ALREADY_OPEN: the 409 code a student page words by band, R2-9)`

**Tables:** `HelpRequest`, `ActivityLog`

---

**Step 2** — `app/api/v1/exercises/[id]/start/route.ts`

> Start an exercise attempt; in a session it is added to the work record.

**Data flow:** student exercise player → POST /api/v1/exercises/[id]/start → studentCanWork (409 ENDED_FOR_STUDENT) → ExerciseAttempt + recordWork(EXERCISE_START) (centre-scoped)

**Related files:**
- `lib/tutoring/work-record.ts`

**Tables:** `ExerciseAttempt`, `ActivityLog`

---

**Step 3** — `app/api/v1/exercises/[id]/submit/route.ts`

> Submit and auto-grade an attempt; in a session the result is added to the work record.

**Data flow:** student exercise player → POST /api/v1/exercises/[id]/submit → gradeAnswers → recordWork(EXERCISE_SUBMIT) only while studentCanWork (centre-scoped)

**Related files:**
- `lib/tutoring/work-record.ts`

**Tables:** `ExerciseAttempt`, `ActivityLog`

---

**Step 4** — `app/api/v1/tutor-notes/route.ts`

> Tutor notes; a note on an enrolment is referenced (not copied) in the work record.

**Data flow:** tutor UI → POST /api/v1/tutor-notes → TutorNote + recordWork(TUTOR_NOTE) (centre-scoped)

**Related files:**
- `lib/tutoring/work-record.ts`

**Tables:** `TutorNote`, `ActivityLog`

---

### ⚙️ Service Layer

**Step 5** — `lib/tutoring/work-record.ts`

> The one writer of the student work record (append-only ActivityLog).

**Data flow:** exercise/help/note/paper/plan routes → recordWork → ActivityLog (centre-scoped)

**Related files:**
- `app/api/v1/exercises/[id]/start/route.ts`
- `app/api/v1/exercises/[id]/submit/route.ts`
- `app/api/academic/help-requests/route.ts`
- `app/api/v1/tutor-notes/route.ts`

**Tables:** `ActivityLog`

---

### 🧪 Test Layer

**Step 6** — `tests/api/tutoring-work-record.test.ts`

> TC-4: every piece of student work in a session lands in one append-only record.

**Data flow:** tests → recordWork / exercise start+submit / help request / tutor note routes → ActivityLog (centre-scoped)

**Related files:**
- `lib/tutoring/work-record.ts`
- `app/api/v1/exercises/[id]/start/route.ts`
- `app/api/v1/exercises/[id]/submit/route.ts`
- `app/api/academic/help-requests/route.ts`
- `app/api/v1/tutor-notes/route.ts`

---

**Step 7** — `tests/db/work-record-append-only.test.ts`

> Real-database check that the work record is append-only (DB trigger).

**Data flow:** test → prisma (real DB, rolled back) → ActivityLog trigger (centre-scoped)

**Related files:**
- `lib/tutoring/work-record.ts`

**Tables:** `ActivityLog`

---
