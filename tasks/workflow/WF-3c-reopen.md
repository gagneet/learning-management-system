# WF-3c: Reopen a session, or one student (done, unreleased)

Part of [WF-3](WF-3-end-of-session.md). Design: `docs/research/session-close-and-resume.md` §2.
Decisions used: 1 (reopen window, `reopenMinutes` from `closeSettingsFor`, organisation default 5, centre 1 up to the
organisation's value), 7 (a student never reopens themselves). Defaults confirmed by the product owner (2026-12-08): a centre
leader may reopen at any time until the wrap-up is saved; a student whose wrap-up is saved cannot be reopened.

## Goal

The tutor ended a student or the whole session by mistake, or the group came back after a break: one tap puts them back.

## Changes

- `POST /api/academic/sessions/[sessionId]/reopen`, body `{}` (the session) or `{ studentId }` (one student). Audited.
  - **Who**: the session's tutor within `reopenMinutes` of the end; a centre leader (CENTER_ADMIN, CENTER_SUPERVISOR of the
    centre, SUPER_ADMIN) with no time limit. Students, parents, other tutors → 403; another centre → 403 (as the end route).
  - **The clock**: `Session` has no ended-at column, so the enrolment's `endedAt` is the end. Session reopen uses the latest
    `endedAt` (the "End session for all" / expiry stamp).
  - **One student**: the session must be LIVE (else 409 "reopen the session"); clears `endedAt` / `endedById`.
  - **Session**: must be COMPLETED; COMPLETED → LIVE, and the students ended at the latest end come back. Students ended
    earlier, one by one, stay ended (reopen them one by one). If the planned end has passed, `endTime` moves to now, so the
    expiry check (end + 15 min) gives 15 more minutes instead of closing it again within the minute.
  - **Wrap-up saved** (`wrapUpAt` set) → that student stays ended; nobody left to reopen → 409.
- `reopenCheck()` and `sessionReopenTargets()` in `lib/tutoring/session-end.ts` (one rule for the route and the console).
- Console: the ended banner offers "Reopen session" (with "until 5:17 pm" for the tutor); the focus panel of an ended
  student offers "Reopen for Mia". Shown only when the server says the reopen is allowed now.

## Tests (`tests/api/session-reopen.test.ts`, written first)

- Negative: student, parent, another tutor → 403; another centre → 403; tutor after the window → 409; wrap-up saved → 409;
  student reopen on a Completed session → 409; session reopen on a Live one → 409; enrolment changed meanwhile → 409.
- Positive: one student back while the others stay ended; the session LIVE again with the students ended at its end;
  a leader after the window; audited.
- Edge: reopen after the expiry job closed it (endTime moves to now); centre override of 1 minute; a student ended earlier
  stays ended when the session reopens; `reopenCheck` at exactly the window's end.
