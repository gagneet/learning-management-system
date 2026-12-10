# WF-5: A session nobody started is resolved, not left "Scheduled" (done in 2.0.0-beta.6, option b without a schema change)

**Goal**: on 2026-12-08 at 4:30 pm, five of eight sessions in the centre read "Scheduled · Ended · not started" and stayed that way.
Everything downstream waits on them for ever: tutor run-sheet "Register: 3 not marked", supervisor "Registers to mark 5", the
parent's Sessions page "Not marked" for five sessions that day, the student's past list "Not marked", and four help requests
"waiting 9 h" in the red tile on the tutor's Home and the supervisor's inbox. `session-expiry` closes LIVE sessions only.

**Decision needed**: what a never-started session becomes. Options: (a) new status `MISSED` set by the expiry job at end + grace;
(b) keep SCHEDULED but require a resolution (Ran without the console / Did not run / Cancelled) from the tutor or supervisor.
(b) fits centres that teach on paper and never press Start; it needs no enum migration if the resolution is a nullable column.

**Done in beta.6** (option b, using the statuses that exist: "it ran" → COMPLETED, "it did not run" → CANCELLED)
- `neverStarted()` in `lib/tutoring/run-sheet.ts`: SCHEDULED and past its end. The run-sheet's first after-session job is "Not started: say whether it ran"
- `components/tutoring/ResolveSession.tsx`: "It ran: take the register" / "It did not run" (asked twice), on the tutor's session page (warning banner) and per row on Today in the centre; PUT `/api/academic/sessions/[id]`, audited
- Today in the centre: KPI "Not started, to resolve" when there are any
- `closeHelpForEndedSessions()` in `lib/tutoring/session-expiry.ts`: open help requests on Completed or Cancelled sessions, and on sessions past end + 15 min that never ran, are closed (CANCELLED, `resolvedAt`); runs with the expiry check in `proxy.ts` and in `job:closeExpiredSessions`
- A session resolved as not run is Cancelled, which parent and student lists already leave out or label "Session cancelled"
- Status chip and phase label no longer say the same thing twice
- Tests: `tests/api/todays-sessions.test.ts` (neverStarted, resolve check, centreDay.unresolved), `tests/api/session-expiry.test.ts` (closeHelpForEndedSessions)

**Done in the WF-13/WF-5 PR** (unreleased)
- Parents (`attendanceWord`) and students (`pastAttendance`) read "Waiting for the centre to confirm" for a past session still
  Scheduled with no attendance; a reported absence still reads "Absent"; a session that ran without a register is still "Not marked"
- Daily reminder `job:remindUnresolvedSessions` (08:00): every never-started session of the last 7 days gets a notification to its
  tutor (link: the session page with "It ran / It did not run"); once a session is 24 h past its end, each centre admin and supervisor
  gets one notification with the centre's count (link: Today in the centre). At most once a day each (a re-run within 20 h sends
  nothing new). Nothing is changed by the job
- Today in the centre lists "Not started on earlier days: did they run?" (last 7 days) with the resolve buttons, so the leaders'
  reminder leads somewhere they can act
- `tests/api/resolve-session.test.ts`: both answers, the two-step cancel (Back changes nothing), the register redirect, a refused save
  and no network
- Decision (default): no auto-complete of never-started sessions; a person says whether it ran

**Still to do**
- Revisit auto-complete if a centre that teaches on paper asks for it (a centre setting, off by default)

**Scope**: `lib/tutoring/session-expiry.ts`, `lib/tutoring/my-day.ts` (labels), `lib/tutoring/run-sheet*.ts`,
`app/dashboard/supervisor/today`, `lib/parent-sessions.ts`, `lib/student-pages.ts`, `lib/help-requests.ts`, schema + migration.

**Acceptance**
- A session past end + grace that was never started appears in one "Needs resolving" list for its tutor and the supervisor, with three choices
- "Ran without the console" → Completed, register due; "Did not run" → no register due, no catch-ups, parents and students see "Did not run"
- Open help requests on a session that is Completed, Cancelled or resolved as not run are closed as "Session ended" and leave the counts
- Parent and student lists never show "Not marked" for a session that did not run
- The status chip and the phase label are not both shown when they say the same thing ("Completed Completed")

**Tests** (write first)
- Negative: a session still inside its time is not flagged; a LIVE session follows TODAY-3, not this; other centres' sessions untouched
- Positive: each resolution sets the expected state; help requests closed once, with an audit entry; counts on Home, Today and the inbox drop
- Edge: resolved "did not run" after a parent had reported an absence (no catch-up is left behind); a session with no students; DST change day

**Related open item**: the cron entries in `tasks/README.md` are still not installed; without `job:closeExpiredSessions` a LIVE
session closes only when someone next loads a page.
