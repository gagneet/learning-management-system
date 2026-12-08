# WF-3e: The outcome drives the next plan; first-try accuracy (done, unreleased)

Part of [WF-3](WF-3-end-of-session.md). Design: `docs/research/session-close-and-resume.md` §3.
Decision 4 (2026-12-08): **Repeat** = the same lesson with the same exercises. Decision 3 is still open: the suggestion keeps the
fixed 80% pass mark and 1.5× time factor, and first-try accuracy is shown to the tutor without changing the suggestion.

## Goal

What the tutor decides in the wrap-up is what the student gets next time, without re-planning by hand.

## Changes

- `lib/tutoring/outcome-progress.ts` `applyAdvances`, called in the wrap-up transaction with what each outcome was before the save:
  - **Advance** (new): the level lesson is completed for this session (`AgeLessonCompletion` COMPLETED with `sessionId`; a lesson
    already MARKED by an assessor keeps its mark); when it is the placement's current lesson (and not lesson 25), the placement
    moves to the next lesson, and the student's next booked plan re-points its untouched items of that lesson (not carried
    work) to the next lesson (title, lesson, first exercise for computer practice). With no next lesson written yet, the plan
    stays. After the save, `refreshLessonProgress` recounts the level (ready for promotion at 25).
  - **Changed away from Advance**: the session's completion is removed and the placement and next plan move back.
  - **Repeat**: nothing moves: the placement stays, so the next plan is the same lesson with the same exercises.
  - **Continue**: nothing moves; unfinished items are carried (WF-3d).
- **First-try accuracy** (WF-7 "still to do"): `ExerciseAttempt.firstTry` (migration `20261208170000_attempt_first_try`) keeps
  the first Check verdict per question (`POST /api/v1/exercises/[id]/check`); `firstTryPercent` counts a checked question by its
  first verdict and an unchecked one by its final answer. The wrap-up shows "90% (first try 70%)" when they differ.

## Tests (`tests/api/outcome-progress.test.ts`)

- Negative: Repeat / Continue / Not assessed / an unchanged Advance / no lesson move nothing; no active placement → nothing;
  a second Check of the same question changes nothing.
- Positive: Advance completes the lesson, moves the placement, re-points the next plan; first verdict recorded.
- Edge: changed from Advance undoes it; an assessor's mark is kept; lesson not current or the last; no next session or no next
  lesson written → placement moves, plan unchanged; first try wrong then right counts wrong; malformed JSON ignored.
