# AUD-simplify-8 One help queue

**Status (2026-12-12):** In review: PR #269 (branch `aud-simplify-8`).

## Goal
Finding M6 (`reports/simplify.md`): the help queue existed three times. Keep one, `components/help/HelpQueue.tsx`, for
tutors and centre leaders.

## What the code said (verified 2026-12-12)
- M6 is right: `HelpRequestList.tsx` was imported by nothing; the supervisor page (234 lines) copied the queue with two
  KPI tiles and response times on each row.
- One more copy M6 didn't list: `HelpRequestDetailPage.tsx`, used only by `/dashboard/supervisor/help/[id]` (the student
  has its own page). The tutor's `[id]` page is already the queue with the item selected.
- L6 (two `ReadAloudButton`s), listed with this slice in the report's tests section, is not help-queue code. Left for a
  later slice.

## Change
- `HelpQueue` serves both. Leaders (any role it lets in other than TEACHER) get the "Centre" eyebrow, **Open now** and
  **Median time to acknowledge today** tiles, "Acknowledged in … · Resolved in …" on each row (`responseTimes()` in
  `lib/help-inbox.ts`) and the tutor's name next to the session. `helpInboxWhere` already scopes by role.
- `/dashboard/supervisor/help` and `/dashboard/supervisor/help/[id]` are one-line routes onto `HelpQueue`. Same URLs.
  A row now opens `/dashboard/supervisor/help/<id>` (the queue with that request selected and its timeline), as the
  tutor's does, instead of `?id=` plus a separate detail page.
- The selected request is read with `canReadStudentRecord` (AUD-simplify-7's owner), not a hand-written centre check:
  same answer for leaders and a tutor with the switch off; an own-only tutor can't open another tutor's student's
  request by URL. A refused or gone id opens the list with the "no longer exists" banner (NOT-10), for leaders too
  (they used to get a 404).
- Deleted `HelpRequestList.tsx` and `HelpRequestDetailPage.tsx`. No API change; the PATCH (compare-and-set, 409),
  `closeHelpForEndedSessions` and the one-active-request index are untouched.

## Tests (`tests/api/help-queue-leaders.test.ts`)
- neg: a TEACHER on `/dashboard/supervisor/help` (and `[id]`) → redirect to `/dashboard`.
- neg: a request `canReadStudentRecord` refuses → `?gone=1`, like a gone one.
- pos: the supervisor sees centre-wide rows (no `session.tutorId` filter), response times, both tiles, the tutor's
  name and `/dashboard/supervisor/help/<id>` links; the tutor sees own-session rows, no tiles or times; the `[id]` page
  shows the request and its timeline.
- edge: an empty queue shows "All clear" with a "See helped requests" link; a step not reached shows "—".
- E2E `tests/help-inbox.spec.ts` (tiles link to filtered lists, response times) is unchanged.
