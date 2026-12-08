# R2-7: Goals a student can finish (todo, P2)

**Seen (Ava, 14+)**: "Set your own goals and tick them off." A goal was added with target 1 Dec 2026 (eight days ago): accepted,
then shown at once as "Target date passed". On the saved goal there is no tick, edit or delete: `app/dashboard/student/goals/page.tsx`
lists goals and `NewGoalForm.tsx` creates them; the date input has no `min`. `app/api/v1/student-goals/[id]/route.ts` already has PATCH and DELETE; the page never calls them.

**Scope**: goal row actions (Done, Edit, Remove with undo), "Done" list below, date `min` = today in the centre's zone and the
same check on the server, a tutor's view of the student's goals on the student profile (read, comment), optional link from a
goal to a level ("Finish Year 8 Maths") so progress fills itself.

**Acceptance**
- A student can mark a goal done, undo it, change its text or date, and remove it
- A target date before today is refused on the form and by the API
- Done goals stay visible with the date achieved; the tutor sees them
- Works with keyboard only; the tick names the goal ("Mark 'Finish lesson 6' as done")

**Tests**
- Negative: another student's goal id → 404; past date → 400; empty text
- Positive: create → done → undo; edit date
- Edge: "today" near midnight in the centre's zone; a goal whose linked level was completed by promotion; 50 goals (paging)
