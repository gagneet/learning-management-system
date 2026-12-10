# WF-10c: The seed's one-off sessions are clash-tested too

Follow-up to [WF-10](WF-10-booking-conflicts.md) and [WF-10b](WF-10b-schedule-and-room.md) ("Not done").

**Goal**: the eleven one-off demo sessions in `prisma/seed.ts` (today's Q&A, HTML workshop, Algebra group, video session and
holiday workshop; tomorrow's two; yesterday's two; last week's two) are checked by a test, not by reasoning. Nobody (tutor,
room, student) is booked twice, among the one-offs or against the demo term, whatever day and time the seed runs.

**Changes**
- New `prisma/seed-one-off-sessions.ts` (pure, no Prisma value import): `oneOffSessions(now, timeZone)` returns each session's
  title, description, provider, start, end, status, tutor (index 0/1), mode, room or meeting link, video room, and enrolments
  (student index 0–3, course index, lesson key, completed, notes). `atCentreTime` moves here from `seed.ts`.
- `prisma/seed.ts`: creates the sessions and the enrolment rows from that list (same sessions, times, rooms, enrolments and
  row order). The mode / room / meeting link are set when the session is created instead of by eight later `update`s (same
  end state); the class links stay where they are.

**Tests** (`tests/api/booking-conflicts.test.ts`, written first)
- Negative: no tutor, room or student clash among the one-offs plus the demo term (`termOccurrences` + `rosters`) plus the live
  room (with `seedLiveSession`'s rule: anything of its tutor, room or students it overlaps is Cancelled), for a seed run on each
  day of one week at 7:00 am, 10:30 am, 1:30 pm, 4:45 pm and 11:30 pm Sydney time
- Positive: the list is the eleven sessions with their enrolment counts (3, 3, 2, 2, 3, 2, 3, 2, 3, 2, 0); moving the CSS
  session onto the 4:00 pm Monday class makes the check fail (the test can see a clash)
- Edge: a session that has ended by "now" is Completed, one still to end is Scheduled; online sessions have no room; a run
  that spans the DST change (Sat 3 Oct 2026, 11:30 pm Sydney)

**Not done**
- The check runs just before the write, not under a lock (WF-10).
