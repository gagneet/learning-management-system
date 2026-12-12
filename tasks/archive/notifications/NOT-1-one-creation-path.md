# NOT-1 One server path for creating notifications

**Status (2026-12-10):** Done (2.5.0, PR #151).

## Goal
Every notification row is written by one helper, so each has a template title, a message, a link and a priority, and a
failed notification never fails the action that caused it.

## Scope
- New `lib/notifications-db.ts`: `notify(type, userId, data, extra?)` (one row, `prisma.notification.create`) and
  `notifyAll(rows)` (`createMany`). Both build the row with `createNotification()`, never throw (log and return 0),
  return the number written. `extra` is the stored `data` when it differs from the template data.
- `NotificationTemplate.getLink` becomes required: every type links somewhere in the app for its reader.
- Move the 12 hand-written writers onto it (the absences route has three; the 13th writer, `POST /api/notifications`, is deleted below): `api/academic/help-requests`, `api/v1/absences` (×3),
  `api/tickets`, `api/tickets/[id]/comments`, `api/v1/student-placements/[id]/lesson-completions`,
  `api/v1/promotion-tests/[id]/attempts`, `lib/academic/lesson-progress.ts`, `lib/tutoring/session-report-db.ts`,
  `lib/rewards/badges.ts`, `scripts/remindUnresolvedSessions.ts`.
- Delete the nine templates nothing sends (`HOMEWORK_SUBMITTED`, `HOMEWORK_GRADED`, `SESSION_STARTING`,
  `SESSION_CANCELLED`, `PARENT_MESSAGE`, `TUTOR_NOTE`, `GOAL_ACHIEVED`, `AWARD_REDEEMED`, `AWARD_FULFILLED`).
  A type comes back with its first sender.
- Delete `POST` and `PATCH /api/notifications` (no caller; POST lets a user write any title/link to another user).
  `GET`, `DELETE`, `/[id]/read`, `/read-all`, `DELETE /[id]` stay.
- `docs/api-reference/api.md` and CHANGELOG.

## Acceptance
- A static scan of `app/`, `lib/` and `scripts/` for `notification.create(` and `notification.createMany(` finds only
  `lib/notifications-db.ts` (a test enforces it).
- Every template's link starts with `/` and not `//`.

## Tests (tests/api/notifications-helper.test.ts)
- Negative: a database error in `notify` resolves to 0 and logs, it does not throw; `POST /api/notifications` is gone
  (no export); no file outside the helper writes `prisma.notification.create`/`createMany`.
- Positive: `notify` writes title, message, link, priority from the template; `notifyAll` writes all rows in one call;
  a help request (`/api/v1/help-requests` re-exports the academic route) still notifies the session tutor with a
  link to the request.
- Edge: `notifyAll([])` writes nothing; `extra` replaces the stored data but not the message; existing route tests
  (absences, tickets, badges, session report, unresolved sessions, lesson progress) still pass unchanged.
