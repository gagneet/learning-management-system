# R2-7: Goals a student can finish (done in 2.1.1, P2)

**Seen (Ava, 14+)**: "Set your own goals and tick them off." A goal was added with target 1 Dec 2026 (eight days ago): accepted,
then shown at once as "Target date passed". On the saved goal there is no tick, edit or delete: `app/dashboard/student/goals/page.tsx`
lists goals and `NewGoalForm.tsx` creates them; the date input has no `min`. `app/api/v1/student-goals/[id]/route.ts` already has PATCH and DELETE; the page never calls them.

**Checked against master before starting**
- Confirmed: the page never called PATCH or DELETE; the date had no `min` and neither route checked it. Also found: PATCH refused
  `isAchieved` from students ("Only staff can mark goals as achieved") because achieving paid points, and DELETE was admin-only.
- The tutor already sees the student's goals (student profile → Goals tab, active and achieved with dates): nothing to add.
- Built: `goalFields()` in `lib/student-pages.ts` (the goal owner, beside `goalRows` / `canCreateGoals`) validates text, kind and
  date (today or later in the centre's zone) for POST and PATCH. A student ticks their own goal done / undoes it; a student
  ticking pays **no** points (mastery-only points); staff confirming pays them once (`awardXP` skips a repeat by goal id).
  14+ edit and remove their own goals (remove has a 6-second undo before the DELETE is sent); under 14 they tick tutor-set goals
  only. Another student's goal is 404.
- Not built (no schema for it, and optional in the slice): tutor comments on a goal, linking a goal to a level. Paging: the page
  lists every goal (no student has near 50).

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
