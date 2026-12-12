# AUD-ui-1: Assign homework (tutor screen) (simplify M1, L8, L12)

Status: Done (2.9.0, PR #230)

## Goal
A tutor sets homework from the app: pick students (or tick a whole group from one of their sessions), one or more
exercises in order, a due day in the centre's time and an optional note. The students are told once and see it on their
Home and Homework pages. Owner decision (AUD-simplify-3): the feature is required, so build the screen.

## Findings (verified against master 2.8.1)
- **M1** confirmed. Nothing in the app created a `HomeworkAssignment`; only `POST /api/academic/homework` and `/batch` did.
- The create routes predate the current rules:
  - Role lists by hand, not `lib/rbac.ts`.
  - A tutor could assign to **any** student in the centre, not only their own (`tutorStudentWhere`).
  - A switched-off exercise (`isActive: false`) could be assigned.
  - The due date was a raw `new Date(...)`: a past date was accepted, and "2026-12-12" meant UTC midnight (11 am in Sydney).
  - Single exercise only: the `HomeworkExercise` junction (multi-exercise, order) was never written, although the
    student player and Homework page already read it.
  - No notification to the student. Batch wrote one audit row for the whole batch with `resourceId: "batch"`.
- **L12** confirmed. `v1/homework{,/[id],/batch}` were one-line re-exports of `academic/homework`; the marking queue PATCHes
  `v1/homework/[id]`. Decision: **v1 is the one prefix** (the client, api.md and older docs all use it). The code moves
  to `app/api/v1/homework`; `academic/homework` and the batch route are gone (the new POST takes arrays, so batch is
  not needed).
- **L8** (part): `/dashboard/tutor/homework/[id]` had no inbound link. The new Homework list links each row to it.

## Scope
- `Permissions.HOMEWORK_MANAGE` (centre admin, supervisor, tutor; super admin has all). POST and PATCH use it.
- `lib/homework.ts` (pure): `homeworkFields(body, todayKey)` validates and dedupes `studentIds` (1 to 30),
  `exerciseIds` (1 to 10, order kept), `dueDate` ("YYYY-MM-DD", today or later in the centre's zone), `notes` (up to 1,000).
  `homeworkDueAt(key, tz)`: 23:59 on that day in the centre's zone.
- `POST /api/v1/homework`: centre from the session only (none → 403); a tutor's students must match `tutorStudentWhere`,
  leaders any active student of the centre; exercises active and `usableExerciseWhere(centre)`; one assignment per
  student with `HomeworkExercise` rows in order; one audit row per assignment with `clientIp`; one
  `HOMEWORK_ASSIGNED` notification per student via `notifyAll`. Parents are not told: the app tells parents about
  reports and badges, not each piece of work (they see homework on the parent overview).
- Screens: `/dashboard/tutor/homework` (list, template B, search student or exercise, status filter, rows link to the
  marking detail) and `/dashboard/tutor/homework/new` (template F). Action card "Homework"; "Set homework" on the
  student profile opens the form with that student ticked.
- Docs: api.md, tutor guide, notifications README, CHANGELOG.

## Tests (`tests/api/homework-assign.test.ts`)
- Negative: a parent or student POST → 403; another centre's (or not the tutor's) student → 404, nothing written; another
  centre's exercise → 404; `centreId` in the body → 403.
- Positive: two students, two exercises → two assignments, each with two `HomeworkExercise` rows in order, two audit rows,
  two notifications (one per student, not per exercise).
- Edge: a switched-off exercise → 404; due "today" in Sydney while it is still yesterday in UTC → accepted, due 23:59
  Sydney; yesterday in Sydney (today in UTC) → 400.
