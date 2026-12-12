# AUD-logic-2: A paper-marked Level Test can promote

Status: In review: PR #252

## Goal
Marking a Level Test that isn't auto-graded sets the attempt's score and result (by the test's pass mark) and, on a
pass, moves the student up through the same path an online Level Test uses (placement lock, history, mastery points,
`ASSESSMENT_PROMOTED`).

## Findings (verified against master 2.11.0)
- Confirmed: `POST /api/v1/promotion-tests/[id]/attempts` ignored the promote screen's `score`/`percentageScore` for a
  paper test and stored a bare `PENDING` attempt.
- Confirmed: releasing a `PROMOTION` mark (`saveMark`, `lib/marking/load.ts`) wrote only feedback and `gradedAt`. The
  attempt stayed `PENDING` for good: nothing ever promoted, and the guide told the tutor to "record the result" again,
  which a graded `PENDING` attempt allows, so the only way up was to re-enter the test as if it were online.
- Not in the report: a tutor can't open the marking queue (no `MARKING_QUEUE_VIEW`), and with no assessor in the centre
  Level Tests are the tutor's to mark (WF-11). So in such a centre only a centre leader could release one.

## Scope
- `lib/academic/promotion-attempt.ts`: `outcomeFor(percentage, test)` (excellence → `LEVEL_SKIPPED`, pass → `PROMOTED`).
- `lib/academic/promotion-attempt-db.ts` (new): `findNextAssessmentAge`/`nextAgeFor` (moved from the route),
  `applyPromotion(tx, …)` (the one promotion write: conditional placement update, history, XP), `notifyPromoted`,
  `settlePaperAttempt` (released mark → score on the test's marks, percentage, outcome; pass → `applyPromotion`; claim of
  the attempt is conditional on `gradedAt: null`, a lost race rolls the promotion back).
- Route POST: optional `percentageScore` (0–100, else 400). It decides the attempt at once when the recorder owns Level
  Test marking (`roleMayMark(role, markOwner(PROMOTION, centreHasAssessor))`: no assessor, or a leader); otherwise the
  attempt waits `PENDING` with that score, which the queue shows as **Tutor's paper score** and the assessor can release
  by leaving the rubric blank.
- `saveMark` PROMOTION release → `settlePaperAttempt`; the marks route audits the `outcome`.
- Promote screen and assessor queue wording; tutor and assessor guides; API reference; CHANGELOG.

Decision: if the student has moved level since the test (or is no longer ready), the release records the score and
result and nobody moves (same as a pass at the top level today).

## Tests (`tests/api/paper-level-test.test.ts`)
- Neg: paper score 150 or "lots" → 400, nothing written; an attempt already decided or in another centre → no write; a
  concurrent release (attempt claim count 0) → null, no notification; a fail moves nobody and pays nothing.
- Pos: with an assessor, a tutor's paper score is kept on the `PENDING` attempt; without one, it decides the test and a
  pass promotes (history, XP, notify); a leader's score decides it even with an assessor; releasing 16/20 promotes.
- Edge: exactly at the pass mark passes; at the excellence mark skips a level; a rubric total (12 of 16) scales to the
  test's marks (15 of 20); the student moved level since → result recorded, nobody moves.
