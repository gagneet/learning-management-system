# WF-4: Small fixes found on the way (done in 2.0.0-beta.6)

- **Planner, "Both"**: only "Meeting link" was shown, so a hybrid session could not be given a room (its chip read "Hybrid" with no
  room, where seeded ones read "Hybrid · Room 2 + online"). Now Both shows the link and the room. `components/tutoring/PlanSessionForm.tsx`
- **Tutor Home, "Sessions today"**: read "5 · Not started yet" at 4:30 pm beside "Nothing left to start today". `sessionsDelta()` now
  says "N ended without starting" when every scheduled session is past its end. `lib/tutoring/my-day.ts`, test in `tests/api/tutor-my-day.test.ts`
- **Plan editor**: student name and level ran together for screen readers and copied text ("Leo Okaformathematics 11.01"). `components/tutoring/PlanEditor.tsx`
- **Register**: the line under an Absent row still said "A catch-up will be created when you save" after saving. Reworded. `AttendanceMarkingClient.tsx`
- `tests/video-sessions.spec.ts` follows the renamed "Register marked" tile (WF-3)
