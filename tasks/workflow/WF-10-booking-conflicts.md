# WF-10: Nobody is booked into two sessions at once (todo)

**Seen**: Jane's parent view for Tue 8 Dec lists "Maths & English — Room 2" (10:00–11:30, hybrid) and "Introduction to Programming -
Live Q&A" (10:00–11:00, online) together; John Teacher is the tutor of both and of "Programming Workshop" at 10:30. The planner let
me add Jane to a 4:25 pm session without checking anything else she had that afternoon. I found no overlap check in
`app/api/sessions/route.ts`, `app/api/academic/sessions/route.ts` or `lib/tutoring/session-plan.ts`. Some of this is seed data, but
the product accepts it.

**Scope**: session create/update and enrolment routes, `components/tutoring/PlanSessionForm.tsx`, a shared `findConflicts()` helper,
`prisma/seed*.ts` (make the demo term conflict-free). Ties in with SCH-4 (session generator), which needs the same check.

**Acceptance**
- Creating or moving a session, or adding a student, reports overlaps for the tutor, each student and the room (same centre, not Cancelled)
- Tutor and room overlaps block; a student overlap warns and needs a tick ("Jane is also in … 10:00–11:30")
- The planner marks a student who is busy at the chosen time in the picker
- The demo seed has no overlapping sessions for one tutor or one student

**Tests**
- Negative: back-to-back sessions (end == start) are not a conflict; a Cancelled session never conflicts; another centre's sessions are ignored
- Positive: tutor overlap → 409 with the clashing session named; student overlap → warning payload, accepted with `allowOverlap`
- Edge: session with no end time (duration, else 60 min); DST change; editing a session does not conflict with itself
