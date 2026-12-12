# AUD-security-7: student writes can't undo marking or write after the session ended

Status: In review: PR #251

Findings: C-M2, C-M3, plus the Lows in the same report sections C3 and C4: C-L6, C-L11
([reports/security-part-C.md](reports/security-part-C.md)). All checked against master at 2.11.0 and confirmed.

## Goal
A student's write never replaces work that is handed in or marked, and never adds to a session that has ended for them.

## Findings as found
- **C-M2** (`lesson-completions` POST): the student upsert wrote `status` with no check on the row, so `MARKED` or
  `COMPLETED` went back to `SUBMITTED`/`IN_PROGRESS`. Mastery and readiness dropped on the next recount, and each
  `SUBMITTED` re-notified the tutor. Confirmed.
- **C-L6** (same route): `score`, `feedback`, `timeSpentMinutes` and `sessionId` were stored as sent; `COMPLETED` skipped
  `markBlock`. Also found: every write set `timeSpentMinutes`/`sessionId` to null when not sent, so marking wiped the
  student's time spent. Confirmed and fixed.
- **C-M3** (`exercises/[id]/start`, `submit`): neither checked `endedAt` or the session status. Confirmed.
- **C-L11** (`submit`): `answers`/`questionTimes` stored as sent, `timeSpent` could be negative. Confirmed.

## Scope
- `lesson-completions` POST: students write only when the row is new or `NOT_STARTED`/`IN_PROGRESS`/`NEEDS_REVISION`,
  through a conditional `update` (`where` includes the status), so a mark at the same moment wins (P2025 → 409). New rows
  via `create` (P2002 → 409). Notice only on a real hand-in (falls out: the prior status can't be `SUBMITTED`). Grader
  fields typed and in range; `sessionId` staff-only and in the placement's centre; `COMPLETED` runs `markBlock`; fields
  not sent are kept.
- `exercises/[id]/start`: with an enrolment, `!studentCanWork()` → 409 (`ENDED_FOR_STUDENT`, or "The session is not
  running", as `student-lessons`).
- `exercises/[id]/submit`: the attempt is always saved and graded; `recordWork` and plan items DONE only while
  `studentCanWork()`. Shape checks for `answers` (≤ 500), `timeSpent` (≥ 0), `questionTimes` (a list ≤ 500).
- Student role guide: two lines under "Things to know". No schema change, no migration, no re-seed.

## Not in scope
- Per-item shape of `answers`/`questionTimes` beyond being a capped list (grading reads only what it needs).
- Lesson completions don't check the session's end: they are level work, not session work, and students can't set
  `sessionId` any more.

## Tests
`tests/api/lesson-completions.test.ts`:
- Neg: student SUBMITTED on MARKED / COMPLETED / SUBMITTED → 409, no write, no notice; IN_PROGRESS on MARKED → 409;
  conditional update finds no row (P2025) → 409, no notice. Grader: string score, score above max, negative score,
  non-number time, non-text feedback → 400; COMPLETED while another marker's claim holds it → 409; another centre's
  `sessionId` → 400.
- Pos: IN_PROGRESS → SUBMITTED updates only an open row and notifies once; a score equal to the row's own max → 201.
- Edge: NEEDS_REVISION → SUBMITTED allowed; a student's `sessionId` is dropped; marking keeps `timeSpentMinutes`.

`tests/api/tutoring-work-record.test.ts`:
- Neg: start with an ended enrolment → 409 `ENDED_FOR_STUDENT`, nothing created or recorded; start in a COMPLETED
  session → 409; submit after the end saves the attempt, no ActivityLog, no plan item DONE; negative `timeSpent`, 501
  answers, non-list `questionTimes` → 400.
- Pos: a live enrolment still records start and submit (existing tests).
- Edge: homework without an enrolment is unaffected.
