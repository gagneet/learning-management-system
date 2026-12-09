# Tasks

One folder per feature. Each slice file is one PR: goal, scope, acceptance criteria, and a test list
(negative / positive / edge) written before the code. Research behind each feature lives in `docs/research/`.
Finished slices move to [archive/](archive/README.md). Statuses checked against the code on 2026-12-07.

## Active

| Folder | Feature | Status | Research |
|---|---|---|---|
| [gamification](gamification/README.md) | GAM-3 to GAM-6 (GAM-1 done, GAM-2 superseded: archived) | GAM-3, GAM-4, GAM-5 partly done; GAM-6 todo | `docs/research/gamification-young-learners.md` |
| [scheduling](scheduling/) | SCH-1 to SCH-6: staff availability (online/physical), templates, session generation | Todo (not started) | `docs/research/staff-scheduling-and-pay.md` |
| [workflow](workflow/README.md) | WF-1 to WF-14: issues from the all-roles live-session walkthrough of 2026-12-08 | Done in 2.0.0 (WF-9 left as is by decision); left: Playwright E2E on a non-production database, a test for the one-off seed sessions | `docs/research/session-close-and-resume.md` |
| [review2](review2/README.md) | R2-1 to R2-14: issues and enhancements from the second all-roles review of 2026-12-09 (three student bands, parent, supervisor, assessor, admin, forms, charts) | 2.1.1 (2026-12-09): R2-1, R2-2, R2-3, R2-7, R2-10, R2-14 done, R2-8 partly (CUR-8). 2.2.0 (2026-12-09): R2-4, R2-5a/b/c, R2-6, R2-8 (rest), R2-9, R2-11, R2-12, R2-13 done; review 2 complete | Sources cited in each slice; `docs/research/gamification-young-learners.md` |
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
