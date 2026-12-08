# WF-10b: The class schedule and a room change check for clashes too

Follow-up to [WF-10](WF-10-booking-conflicts.md) ("Not done").

**Goal**: the two writes WF-10 left unchecked use the same check. A class schedule rule (SCH-4) never creates a session that
double-books the class's tutor, and a room change on `/mode` never double-books a room.

**Changes**
- `lib/tutoring/booking-conflicts.ts`: `findConflicts` splits into `bookingsFor(db, centreId, slot)` (the one centre-scoped
  query, returning `Booking[]`) and the pure `conflictsWith`. New pure `conflictsWithAny(slots, bookings)`: every clash of
  several slots, so a whole schedule is checked with one query over its span.
- `POST /api/academic/classes/[id]/schedule`: works out every occurrence first, then in one transaction checks them all and
  creates the rule and the sessions. A tutor clash on any occurrence → 409 (the `conflictRefusal` body, each clashing session
  named with its date and time) and nothing is written, not even the rule. Students = the class's ACTIVE members: a clash
  warns (`canOverride: true`) and goes ahead with `allowOverlap: true` (201 `warnings`, audit `overlapAccepted`). Occurrences
  the class already has at the same start are skipped, as before, and are not checked against themselves.
  The rule has no room (generated sessions are PHYSICAL without a location), so there is no room to check.
- `PATCH /api/academic/sessions/[sessionId]/mode`: when the result has a room (PHYSICAL with a location), checks that room at
  the session's time, leaving out the session itself → 409 naming the clashing session. Only the room is checked: the time,
  tutor and students do not change here. Switching to ONLINE clears the room, so nothing is checked.
- `ScheduleRuleForm` shows the 409 message (as now) and, for a student clash, a tick "Schedule them anyway" that resends with
  `allowOverlap`. `/mode` has no UI caller.

**Tests** (`tests/api/booking-conflicts-schedule.test.ts`, written first)
- Negative: an occurrence back-to-back with the tutor's other session is fine; another centre's sessions are never read (query
  has the class's centre); switching to ONLINE checks no room; the mode change does not clash with the session itself
  (`id: { not }`); a forbidden caller writes nothing
- Positive: tutor clash on the third week → 409 naming that session, no rule and no sessions created; student clash → 409
  `canOverride`, 201 with `allowOverlap` and the audit records it; room clash on `/mode` → 409 naming the session, no update
- Edge: a booking overlapping two occurrences is named once; a weekly rule with no days → 400; DST (Sydney, rule starting Fri 2 Oct 2026 at 16:30, the clocks change on Sun 4 Oct): occurrences stay at 4:30 pm
  local, so the check is asked about the right instants; an existing class session at the same start is skipped, not refused

**Not done**
- Skipping just the clashing dates (the form would need to list them first); the whole rule is refused instead.
- The one-off sessions in `prisma/seed.ts` still have no test: they are created inline in a 4,000-line `main()`, so testing
  them means extracting them first.
