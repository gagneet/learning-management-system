# TODAY-2: Today's Sessions and Today in the centre (PR #100, done)

**Goal**: Home is the workload dashboard; `/dashboard/tutor/my-day` is the run-sheet for today's sessions; supervisors get the
same view across the centre at `/dashboard/supervisor/today`.

**Scope**: `lib/tutoring/run-sheet.ts` (runSheetChecks, rosterRows, sheetSummary, centreDay), `lib/tutoring/run-sheet-load.ts`,
`app/dashboard/tutor/my-day/page.tsx`, `app/dashboard/supervisor/today/page.tsx`, Home's Up next (`upNext`), nav cards and shortcuts.

**Acceptance**
- Before a session: students without a plan (absent ones left out), paper labels for written work (not online), reported absences, open catch-ups
- After a session (completed, or its time is over): register until every student is marked; unmarked paper
- Who's booked: planned items (skipped left out), done count, register state; open for live and next sessions
- Home's sessions card shows only what's running and the next session, linking to Today's Sessions
- Centre view: CENTER_ADMIN and CENTER_SUPERVISOR only; tutors counted by id; 60 s refresh on both pages; 44 px targets

**Tests** (`tests/api/todays-sessions.test.ts`, `tests/tutor-pages.spec.ts`)
- Negative: cancelled session has no checks; finance, students, parents and assessors have no Today card; online sessions don't ask for labels
- Positive: "1 of 2 students has no plan"; "Register: 1 not marked"; "3 paper pieces to mark"; centreDay counts; loader scoped to tutor + centre, midnight in Sydney
- Edge: PENDING register entry is not marked; a scheduled session past its end counts as after; two tutors with one name are two tutors
