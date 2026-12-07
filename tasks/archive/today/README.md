# Today: one page per job (Home vs today's run-sheet), and sessions that end

Research: the design page plan (`design_handoff_aetherlearn/designs/Design Guidelines & Page Plan.dc.html`) merged tutor Home and My Day;
product review (2026-12-07) split them by job, as comparable products do (TutorCruncher dashboard vs calendar, Teachworks dashboard
vs calendar, Canvas dashboard vs List View; centre-wide day timetables in SchoolTracs and Tutorbase). Featuretrace tags:
`tutor-my-day`, `todays-sessions`, `session-expiry`. Milestone "AetherLearn Redesign".

| Slice | Goal | PR | Status |
|---|---|---|---|
| [TODAY-1](TODAY-1-home-tiles.md) | Tutor Home tiles count what the pages they open list | #99 | Done |
| [TODAY-2](TODAY-2-run-sheet.md) | Today's Sessions run-sheet (tutor) and Today in the centre (supervisor) | #100 | Done |
| [TODAY-3](TODAY-3-session-expiry.md) | Live sessions close when their time is up; Up next and labels move on | #100 | Done (cron entry to install) |

Roles reviewed and left with one Home: student (Home is built around today's session and plan), parent (Next session with
Report absence), assessor (queue, no sessions), finance (no sessions).
