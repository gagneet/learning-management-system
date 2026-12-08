# Tasks

One folder per feature. Each slice file is one PR: goal, scope, acceptance criteria, and a test list
(negative / positive / edge) written before the code. Research behind each feature lives in `docs/research/`.
Finished slices move to [archive/](archive/README.md). Statuses checked against the code on 2026-12-07.

## Active

| Folder | Feature | Status | Research |
|---|---|---|---|
| [gamification](gamification/README.md) | GAM-3 to GAM-6 (GAM-1 done, GAM-2 superseded: archived) | GAM-3, GAM-4, GAM-5 partly done; GAM-6 todo | `docs/research/gamification-young-learners.md` |
| [scheduling](scheduling/) | SCH-1 to SCH-6: staff availability (online/physical), templates, session generation | Todo (not started) | `docs/research/staff-scheduling-and-pay.md` |
| [workflow](workflow/README.md) | WF-1 to WF-14: issues from the all-roles live-session walkthrough of 2026-12-08 | Released in 2.0.0-beta.6: WF-2, WF-4, WF-5 done; WF-1, WF-3, WF-6, WF-7, WF-8, WF-12, WF-13 partly. WF-3 (end for one / all, wrap-up, resume, report) needs seven decisions; WF-9 left as is; WF-10, WF-11, WF-14 todo | `docs/research/session-close-and-resume.md` |
| [staff-pay](staff-pay/) | PAY-1 to PAY-7: staff positions, rate cards, pay lines, approval/export, cost metrics dashboard | Todo (not started) | `docs/research/staff-scheduling-and-pay.md` |

## Open operational items

- Install the session-expiry cron entry on the server (TODAY-3): `*/5 * * * * cd /home/gagneet/lms && npm run job:closeExpiredSessions`.
  The daily jobs in CLAUDE.md (`job:escalateTickets`, `job:generateCatchups`, `job:updateOverdueCatchups`) aren't in the crontab either.

## Archived (done)

| Folder | Feature | PRs |
|---|---|---|
| [archive/tutoring-core](archive/tutoring-core/TASKS.md) | Tutoring core TC-0 to TC-10 | #51, #53, #55–#59 |
| [archive/ux](archive/ux/README.md) | UX-1 to UX-8: cards, lists, help requests, touch, young band, dead ends | #69, #74–#81 |
| [archive/today](archive/today/README.md) | TODAY-1 to TODAY-3: Home tiles, Today's Sessions / Today in the centre, session expiry | #99, #100 |
| [archive/gamification](archive/gamification/) | GAM-1 (done), GAM-2 (superseded by mastery-only XP), the old next-session prompt | #63, #90 |
