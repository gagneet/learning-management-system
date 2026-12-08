# WF-10: Nobody is booked into two sessions at once (done, unreleased)

**Seen**: Jane's parent view for Tue 8 Dec lists "Maths & English — Room 2" (10:00–11:30, hybrid) and "Introduction to Programming -
Live Q&A" (10:00–11:00, online) together; John Teacher is the tutor of both and of "Programming Workshop" at 10:30. The planner let
me add Jane to a 4:25 pm session without checking anything else she had that afternoon. I found no overlap check in
`app/api/sessions/route.ts`, `app/api/academic/sessions/route.ts` or `lib/tutoring/session-plan.ts`. Some of this is seed data, but
the product accepts it.

**Goal**: the product refuses to double-book a tutor or a room, warns before it double-books a student, and the demo seed
shows a clean timetable.

**Scope**: session create/update and enrolment routes, `components/tutoring/PlanSessionForm.tsx`, a shared `findConflicts()` helper,
`prisma/seed*.ts` (make the demo term conflict-free). Ties in with SCH-4 (session generator), which needs the same check.

**Acceptance**
- Creating or moving a session, or adding a student, reports overlaps for the tutor, each student and the room (same centre, not Cancelled)
- Tutor and room overlaps block; a student overlap warns and needs a tick ("Jane is also in … 10:00–11:30")
- The planner marks a student who is busy at the chosen time in the picker
- The demo seed has no overlapping sessions for one tutor or one student

**Changes**
- `lib/tutoring/booking-conflicts.ts` (pure, client-safe; no Prisma value import): `overlaps()` (half-open, so back-to-back is fine),
  `conflictsWith()` (one slot against a list of sessions), `clashingPairs()` (every clash in a whole timetable, used by the seed
  test), `conflictRefusal()` (the 409 body and its messages), and `findConflicts(db, centreId, slot)` (one query: same centre,
  not Cancelled, not the session being edited, starting before the slot ends and less than a day before it starts).
  A session with no end time ends at start + duration, else start + 60 min (`sessionEnd` in `lib/tutoring/my-day.ts`).
  Rooms match on `physicalLocation`, trimmed and case-blind; online sessions have no room.
- `POST /api/academic/sessions/manage` (planner create), `PUT /api/academic/sessions/[sessionId]` (when start or end change; also
  refuses an end before the start) and `POST /api/academic/sessions/[sessionId]/students` (add one student):
  tutor or room clash → 409 `{ error, blocking, warnings, conflicts, canOverride: false }`; student clash without
  `allowOverlap: true` → 409 `{ …, canOverride: true }`; with it the write goes ahead, the response carries `warnings`, and the
  audit entry records `overlapAccepted`
- Planner (`app/dashboard/tutor/planner/page.tsx` → `PlanSessionForm`): each student comes with their sessions for the next 12 weeks;
  once a start time is set, a busy student shows "Busy: also in “…” 4:00 pm–5:30 pm", and a tick "Book them anyway" appears
  (sent as `allowOverlap`). A 409 from the server shows its message and, for a student clash, the same tick
- Seed: the 10:30 "Programming Workshop" clash moves to 11:00–12:00; "HTML Basics Workshop" ends at 3:00 pm (it overlapped
  "Algebra Study Group" for Jane); tomorrow's "CSS Styling Techniques" moves to 2:00–3:30 pm and last week's "Algebraic
  Expressions Workshop" to 3:00–4:00 pm (both could run into the 4 pm term classes); "Saturday Maths (online)" moves to 8:30 am (it
  ran into the 10:00 one-off sessions on a Saturday); and `seedLiveSession` cancels any other session of the live room's tutor or
  students that overlaps it (the live room is placed at "now", so which seeded session it lands on depends on when the seed runs)

**Tests** (`tests/api/booking-conflicts.test.ts`, written first)
- Negative: back-to-back sessions (end == start) are not a conflict; a Cancelled session never conflicts; another centre's sessions are
  ignored (the query is centre-scoped); an online session has no room clash
- Positive: tutor overlap → 409 with the clashing session named; room overlap → 409; student overlap → 409 warning with
  `canOverride`, accepted (201) with `allowOverlap`; the add-a-student route warns the same way
- Edge: session with no end time (duration, else 60 min); DST change (Sydney, 4 Oct 2026: a 1:30–3:30 am local session is 60 real
  minutes); editing a session does not conflict with itself; the demo term (`termOccurrences` + `rosters`) has no tutor, student or
  room clash for a seed run on any day of the week

**Not done (follow-ups)**
- ~~SCH-4: `POST /api/academic/classes/[id]/schedule` still bulk-creates a class's sessions without this check~~ done in
  [WF-10b](WF-10b-schedule-and-room.md)
- ~~`PATCH /api/academic/sessions/[sessionId]/mode` can change the room without a room check~~ done in WF-10b
- The check runs just before the write, not under a lock: two people booking the same tutor in the same second can both succeed
- The one-off sessions in `prisma/seed.ts` are checked by reasoning (all between 10:00 and 4:00 pm, apart from the live room),
  not by a test (still: they are inline in the seed's `main()`, see WF-10b)
