# LP-5 Copy, edit and write lessons for a centre

**Status (2026-12-10):** Todo. Needs LP-1. Decision 1 in the README (who may edit) to be taken first.

## Goal
A supervisor or centre admin can copy a platform lesson to their centre and change its plan, Quick Check wording and
resources, write a new lesson for a level, and go back to the platform version. Tutors send a suggestion (if decision 1
stands) that a leader accepts or declines.

## Scope
- Reuse the centre-authored path: `POST /api/v1/assessment-levels/[id]/lessons` and `lib/academic/curriculum.ts` (function
  lens on both before editing). Add **Copy to my centre**, **Edit plan** and **Use the platform version** on the lesson.
- Editor: a form over the `LessonPlan` fields (lists as add/remove rows), validated with `parseLessonPlan` on the server.
- Suggestions: a `ROLE_CHANGE`-style approval kind (`LESSON_SUGGESTION`) carrying the proposed plan; accepting writes the
  centre copy.
- Every create, update and revert audited (`auditUpdate`, `clientIp(request)`); centreId from the session only.

## Acceptance
- A centre's copy is used everywhere for that centre (LP-2, LP-3, LP-4, readiness counts in `withLessonsRequired`), and no
  other centre is affected.
- Reverting removes the centre copy; work already marked against it keeps its record.

## Tests
- Negative: tutor cannot edit directly (if decision 1 stands); a centre admin cannot edit another centre's copy or the
  platform lesson; invalid plan refused with field errors; centreId in the body ignored.
- Positive: copy → edit → shown to that centre's tutor and student; suggestion → accept → applied; audit rows written.
- Edge: platform plan changes after a centre copied it (the copy is kept, the editor shows "platform version changed");
  a new centre-written lesson changes the level's lesson count for promotion readiness.
