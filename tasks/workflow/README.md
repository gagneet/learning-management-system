# Workflow review: one live session, every role (2026-12-08)

Source: a walkthrough of https://lms.gagneet.com on 2026-12-08 with the demo accounts, two browsers at once: John Teacher planned,
started and ended a hybrid session ("UX walkthrough live test", 4:25 pm Sydney) while Mia Chen (5–8) and Leo Okafor (9–13) worked in it;
then the same session was followed through the parent (Robert Johnson, twice: after the session and again for WF-14), supervisor,
super admin and assessor screens. Each slice is one PR. Featuretrace tags touched: `centre-time` (new), `catchups` (new marker),
`student-pages`, `tutoring-plan`, `tutoring-workspace`, `tutoring-console`, `tutor-my-day`, `todays-sessions`, `session-expiry`.

What works well and should not change: the planner's staggered one-to-one times; help request → console in under 15 s; the reply
and "Kept trying" star reaching the student; the absent → catch-up chain; the parent absence dialog; role redirects.

| Slice | Goal | Priority | Status after 2.1.0 |
|---|---|---|---|
| [WF-1](WF-1-centre-time-everywhere.md) | Every date and time is centre time, day-first | P1 | Done: every screen, audit From/To in centre days, lint rule |
| [WF-2](WF-2-student-join.md) | A student's Join button never dead-ends | P1 | Done |
| [WF-3](WF-3-end-of-session.md) | Ending, resuming and reporting a session | P1 | First step done; **WF-3a done** (2.0.0-beta.7); **WF-3b done** (2.0.0-beta.8); **WF-3c to WF-3f done** (2.0.0-beta.9); all seven decisions taken 2026-12-08; decision 3 built in [WF-3g](WF-3g-mastery-rules.md) (2.0.0) |
| [WF-4](WF-4-small-fixes.md) | Small fixes found on the way | P2 | Done |
| [WF-5](WF-5-sessions-never-started.md) | A session nobody started is resolved, not left "Scheduled" | P1 | Done (no schema change); follow-ups done in the WF-13/WF-5 PR (parent/student wording, daily reminder, component test); auto-complete left out by decision |
| [WF-6](WF-6-register-and-console.md) | The register and the live console agree | P1 | **Done** (beta.6 + beta.9: one-tap presence, catch-up at session end, "Not here yet", student told) |
| [WF-7](WF-7-plan-item-integrity.md) | "Done" means done; every student has real work | P1 | Server guard and planner warning done; first-try results in WF-3e; "says finished" and planner default subject (2.0.0-beta.9); Science content in WF-7b; Reading, Writing and STEM content in [WF-7c](WF-7c-reading-writing-stem.md) |
| [WF-8](WF-8-console-wording.md) | Console states say one thing each | P2 | **Done** (beta.6 + beta.9: "Waiting for you · N min" in the queue, header summary only while live; defaults taken) |
| [WF-9](WF-9-demo-logins.md) | The public demo does not hand out a super admin | P0 | **Left as is by decision (2026-12-08)** |
| [WF-10](WF-10-booking-conflicts.md) | Nobody is booked into two sessions at once | P1 | **Done (2.0.0-beta.9)**: tutor/room block, student warns; planner marks busy students; seed clean. Class schedule generator (SCH-4) and room change on `/mode` checked in [WF-10b](WF-10b-schedule-and-room.md) (2.0.0); seed one-offs tested in [WF-10c](WF-10c-seed-sessions.md) |
| [WF-11](WF-11-marking-ownership.md) | One owner per item to mark; the right rubric | P2 | Done (2.0.0-beta.9): simple rule taken as the default |
| [WF-12](WF-12-parent-gaps.md) | Parent: paying, never-run sessions, level story | P2 | **Done (2.0.0-beta.9)**: payment instructions, level story, empty figures, "Did not run"; never-started sessions on parent lists left to WF-14 |
| [WF-13](WF-13-polish.md) | Counts, labels and names (polish list) | P3 | Done in the WF-13/WF-5 PR; sign-in timing (1.2 s at 150 ms, measured on 2.0.0) and `.gitattributes` in [WF-13b](WF-13b-signin-and-line-endings.md) |
| [WF-14](WF-14-parent-session-view.md) | What a parent can see and do about a session | P1 | Done (late / join online in [WF-14b](WF-14b-late-online.md); "Absent or late?" and the session-page chip in [WF-14c](WF-14c-absent-or-late.md)) |

Left after 2.1.0: a Playwright E2E pass on a non-production database (WF-10 one-off seed sessions tested in [WF-10c](WF-10c-seed-sessions.md)).

Next session: [NEXT-SESSION.md](NEXT-SESSION.md).

## Verified for 2.1.0

On the release branch (master with #122–#124 merged): `npx tsc --noEmit` clean; `npx vitest run` 1900 passed, 1 skipped;
`npm run lint` 0 errors; `next build` OK; featuretrace maps and index current. **Not run**: Playwright E2E (needs a
non-production database).

## Verified for 2.0.0

On the release branch (master with #116–#120 merged): `npx tsc --noEmit` clean; `npx vitest run` 1851 passed, 1 skipped (`tests/db`,
no database); `npm run lint` 0 errors; `next build` OK (footer shows "Version 2.0.0"); featuretrace maps and index current.
**Not run**: Playwright E2E (needs a non-production database).

## Verified for 2.0.0-beta.6

`npx tsc --noEmit` clean; `npx vitest run` passing (counts in the release commit message); `eslint app components lib scripts`: 0 errors,
and no warnings in the files changed. Run in a Linux scratch copy of this folder. **Not run**: Playwright E2E (needs a database and a
running server; two specs were edited to follow the changes: `tests/video-sessions.spec.ts`, `tests/tutoring-workspace.spec.ts`),
`next build`, and the featuretrace / repolens regeneration (`docs/featuretrace/`, `docs/tech/generated/`, owners, lens). The changes
are **not deployed**: none of them has been seen on the live site.

## Data left on the demo server by the walkthrough

- Session "UX walkthrough live test" (Tue 8 Dec, 4:25 pm, John Teacher; Jane, Leo, Mia), Completed, with a register.
- One help request from Mia (Helped), one "Kept trying" star for Mia, one catch-up for Leo (due 15 Dec).
- Jane reported absent from "Variables Deep Dive", Wed 9 Dec 10:00 am (reason: "Dentist appointment (UX walkthrough test)"), with its catch-up.
- Ticket TICK-2026-YNJBKI-0009 raised by Robert Johnson ("Question for John Teacher about today's 4:25 pm session (UX walkthrough test)").
Re-seeding clears all of it.
