# WF-8: Console states say one thing each (done: beta.6 + unreleased)

**Seen**
- Mia asked for help: header "1 stuck", tile "Stuck · Asked for help", but Room at a glance "Needs help 0" and "Nobody waiting",
  while "Needs you now" listed her. Two words (Needs help, Stuck) for overlapping things, and "Nobody waiting" beside a waiting student
- Before the session started, and for students who never arrived, tiles read "On track · Working"
- After Leo skipped ahead, two students were "Waiting for you" at once and "Needs you now" said "Nobody needs you right now"
- In "Needs you now" at ~1100 px the reason and the "Go to student" button overlap

**Correction to the first write-up**: "Needs help" is by design only URGENT and HIGH requests; a MEDIUM or LOW request shows as
"Stuck · Asked for help" (`studentState`). That triage stays. What was wrong was the summary beside it.

**Done in beta.6**
- "Nobody waiting" / "Avg wait" counts every student with an open help request, whatever its priority (`roomSummary`)
- "Needs you now" quotes the student's own words for any request, not only urgent ones
- Outside a live session tiles read "Session not started" / "Session ended, plan not finished" (`studentState` takes `sessionStatus`)
- The Needs-you-now row keeps its two-line layout until 1280 px, so the reason and the button no longer overlap in the narrow column
- Tests: `tests/api/tutoring-console.test.ts`, `tests/api/tutor-live-console.test.ts`

**Done after beta.8 (unreleased, branch `wf-6-presence`; defaults taken)**
- New need state `waiting` ("Waiting for you"): the current item is tutor-led, still to do, and its planned start has passed.
  It is listed in "Needs you now" as "Waiting for you · N min" (minutes since the planned start), longest first, after help, idle
  and stuck. A tutor-led item in progress is "With you" (the student the tutor is with); before its start, "With you next"
- New need state `away` ("Not here yet") with WF-6
- The header summary ("3 on track") is shown only while the session is LIVE

**Scope**: `lib/tutoring/console.ts`, `components/tutoring/ConsoleParts.tsx`, `lib/design/tokens.ts` (need states).

**Acceptance**
- A help request always counts as "Needs help"; "Stuck" is only inferred (no progress for N minutes)
- "Nobody waiting" is derived from the same list as "Needs you now"
- Before Start every tile reads "Not started"; a student who has not arrived reads "Not here yet" (with WF-6)
- A student whose current item is tutor-led and who is not the one the tutor is with appears in "Needs you now" as "Waiting for you · N min"
- The Needs-you-now row wraps without overlap from 1024 px

**Tests**: extend `tests/api/tutoring-console.test.ts` and `tests/api/tutor-live-console.test.ts`
- Negative: a resolved help request no longer counts; a SCHEDULED session has no "On track"
- Positive: open help → Needs help 1, waiting 1; two tutor-led waits → both listed, longest first
- Edge: help request on a tutor-led item; student done with everything
