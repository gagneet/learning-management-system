# AUD-security-5: ended sessions keep their students and times

Status: Done (2.9.0, PR #224)

Findings: B-M2, B-M4, B-L9 ([reports/security-part-B.md](reports/security-part-B.md), [reports/security.md](reports/security.md)). All three checked against master at 2.8.1 and confirmed.

## Goal
Once a session has ended, nobody can take a student's record out of it, add a student to it, or (as its tutor) move or
rename it.

## Rules (`lib/tutoring/session-end.ts`, pure, next to `reopenCheck`)
- `enrolmentAddBlock(status)` (B-L9): adding a student to a `COMPLETED` or `CANCELLED` session → 409. `SCHEDULED` and
  `LIVE` unchanged.
- `enrolmentRemoveBlock(status, enrolment)` (B-M2): removal only undoes a booking made by mistake. Allowed only when the
  session is `SCHEDULED`, the enrolment has no `endedAt`, no `wrapUpAt`, no `SessionReport`, and no outcomes, tutor notes,
  paper work, exercise attempts, help requests, homework, presence or activity rows. Otherwise 409 with the reason; a
  started session points the tutor to "End session for this student". Plan items are not counted: they are the generated
  plan, not work. Chose refuse over soft-delete: no schema change, and a booking made by mistake before the session runs
  is the only case that needs removal. Uploaded files can no longer be orphaned, because no enrolment with `PaperWork`
  is deleted.
- `endedSessionEditBlock(role, session, next)` (B-M4): a TEACHER changing `title`, `startTime` or `endTime` of a
  `COMPLETED` or `CANCELLED` session → 409 "… Ask a supervisor." Values sent unchanged pass, as do other fields
  (`recordingUrl`, `description`) and status changes (the reopen route is the way back). Centre leaders keep the
  existing PUT as their correction path; it already audits title, start and end before and after.

## Not in scope
- Attendance rows are not counted for removal: they hang off the session and student, not the enrolment, so removal
  doesn't delete them.
- No screen calls these three routes today (the tutor console uses end/reopen/attendance), so no UI or role guide
  changes; the 409 `error` text is written for a person.
- B-M1 (conditional status write in the same PUT) is AUD-security-4.

## Tests (`tests/api/session-ended-edits.test.ts`)
- Neg: DELETE on a COMPLETED session (wrapped up, released report) → 409, no delete, no audit. DELETE on a SCHEDULED
  session with paper work → 409. POST into COMPLETED / CANCELLED → 409, no create. TEACHER PUT later `endTime` or new
  `title` on COMPLETED → 409, no update, no audit.
- Pos: DELETE a SCHEDULED booking with no work → 200 and audited. Leader PUT title on COMPLETED → 200, audited before
  and after.
- Edge: LIVE removal refused with "End the session for this student"; `endedAt`/`wrapUpAt` set on a SCHEDULED session
  refused; TEACHER PUT with unchanged title/times plus `recordingUrl` on COMPLETED → 200; LIVE session title change by a
  tutor still allowed; a session with no `endTime` gaining one counts as a change. The delete repeats the rule in its
  `where` (session Scheduled, no end, wrap-up, report or work rows), so a start or work landing between check and delete
  deletes nothing → 409 "changed meanwhile" (review on #224).
