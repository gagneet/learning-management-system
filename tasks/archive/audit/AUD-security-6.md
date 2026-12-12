# AUD-security-6: Level Test integrity (C-M1, C-L1, C-L2)

Status: Done (2.9.0, PR #226)

## Goal
A Level Test result is a real academic decision: it moves the placement, pays mastery points and tells the family. It
must not be possible to retry until a pass.

## Findings (verified against master 2.8.1)
- **C-M1, confirmed.** `POST /api/v1/promotion-tests/[id]/attempts` let a `STUDENT` submit their own attempt, the
  attempt kept `isCorrect`/`marksAwarded` per question and the student/parent strip removed only `correctAnswer`. There
  was no limit, no cooldown, and a `FAILED` attempt left `readyForPromotion` true. The only UI caller is the tutor's
  `app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx` (confirmed by grep).
- **Sibling leak, not in the report:** `GET /api/v1/student-placements/[id]` returns the last three attempts, answers
  included, to a student or parent. Fixed the same way.
- **C-L1, confirmed.** `GET /api/v1/promotion-tests/[id]` stripped only `correctAnswer`; `hint`/`explanation` reached
  students.
- **C-L2, confirmed.** The attempt was created before the grading transaction, so a lost race left a `PENDING` row in
  the marking queue.

## Scope
- `lib/academic/promotion-attempt.ts`: `PROMOTION_RETRY_COOLDOWN_HOURS` (24), `retryBlock`, `publicAttempt`.
- Attempts route: staff only; grade first, then one transaction that locks the placement row (conditional
  `updateMany` on `readyForPromotion` + level), checks `retryBlock` against the placement's `PENDING`/`FAILED` attempts at
  this level, creates the attempt with its result, and promotes. XP and `ASSESSMENT_PROMOTED` unchanged for a pass.
- GET attempts and placement GET: `publicAttempt` for non-staff. Test GET: `publicQuestions()` for non-staff.
- Tutor guide, API reference, CHANGELOG.

Cooldown choice: 24 hours stops a retry in the same session but leaves the next session free, even for a daily student.
A `FAILED` attempt keeps `readyForPromotion` (the lessons are still mastered).

## Tests (`tests/api/level-test-integrity.test.ts`)
- Neg: a STUDENT or PARENT POST gets 403 and writes nothing; a second attempt within the cooldown gets 409; an attempt
  waiting to be marked blocks a new one (409); a parent GET of attempts has no `isCorrect`/`marksAwarded`; a student GET
  of the test has no `correctAnswer`/`hint`/`explanation`.
- Pos: a tutor records a pass: placement moves up, XP paid, student notified; a fail pays nothing; staff still see the
  marking and the key.
- Edge: a concurrent double submit (the placement already promoted under the lock) gets 409 and creates no attempt;
  exactly at the cooldown limit is allowed; a marked `PENDING` attempt no longer blocks.

## Left for the owner
- A paper-marked (not auto-graded) test: the tutor screen sends `score`/`percentageScore`, but the route ignores them and
  stores `PENDING`; releasing the mark in the marking queue sets only feedback. Nothing then records the promotion.
  Pre-existing, out of scope here.
