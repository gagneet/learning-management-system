# WF-7: "Done" means done; every student has real work (partly done in 2.0.0-beta.6)

**Goal**
- Leo pressed "I've finished" on his computer item without opening the exercise. It became Done, the tutor saw "1 of 3 plan
  items done" with nothing to show it was unattempted, and his plan moved on. `PATCH /api/academic/plan-items/[id]` checks only
  that the session is LIVE and the transition is allowed
- Jane's most recent subject was Science, which has no level lessons: the planner gave her "Tutor-led teaching", "Computer
  practice" and "Written work" with no lesson and no exercise, and nothing warned the tutor before creating the session
- A second-try correct answer scores full marks (Mia: wrong then right on question 2 → 10/10, 100%): decide whether the
  record should show first-try accuracy to the tutor while the student still sees mastery

**Done in beta.6**
- `PATCH /api/academic/plan-items/[id]`: a student cannot set a COMPUTER item with an exercise to Done without an attempt handed in for that
  session (409 "Finish the practice and hand it in first…"); the tutor still can; items with no exercise are unaffected
- Student session page: "I've finished" is not offered on computer practice that has an exercise (handing it in finishes the item)
- Planner: a picked student whose subject has no lesson ready gets a warning under their name, and the subject list marks "(no lesson ready)"
- Tests: `tests/api/tutoring-plan-routes.test.ts` (negative, positive, edge, tutor override); `tests/tutoring-workspace.spec.ts` follows

**Still to do**
- ~~"Says finished" marker for the tutor on student-finished written work with no photo~~ (wf-11-marking: console focus checklist)
- ~~First-try and final results in the tutor's record (needed by WF-3e)~~ (WF-3e: wrap-up shows both)
- ~~Default the planner's subject to one that has a lesson when the most recent has none~~ (wf-11-marking: `defaultPlanSubject`)
- ~~Science (and STEM) have no level lessons in the seed: content, or hide those subjects from planning~~ ([WF-7b](WF-7b-science-content.md): 6 Science lessons per level seeded; [WF-7c](WF-7c-reading-writing-stem.md): 6 Reading and 6 Writing lessons and 4 STEM projects per level. A subject a centre leaves without lessons still gets the planner flag "No STEM lessons at …: pick another subject above or add content")

**Scope**: `app/api/academic/plan-items/[id]/route.ts`, `lib/tutoring/plan.ts`, `lib/tutoring/session-plan.ts`,
`components/tutoring/PlanSessionForm.tsx`, `components/tutoring/StudentWorkspace.tsx`, `lib/exercises.ts`.

**Acceptance**
- A COMPUTER item with an exercise cannot be set Done by the student without a submitted attempt; the button reads "Start practice"
  until then. The tutor can still mark it Done or Skip
- A student-finished item with no evidence (written work without a photo, computer without an attempt) is shown to the tutor as "says finished"
- The planner flags a student whose plan has no lesson ("No Science lessons at Year 4: pick another subject or add content") and
  defaults the subject to one that has lessons
- The tutor's record shows first-try and final results; the student's screen is unchanged

**Tests**
- Negative: student PATCH Done on a computer item with no attempt → 409 with a plain message; another student's item → 404
- Positive: attempt submitted → item Done automatically (today's behaviour, keep); tutor override works
- Edge: exercise deactivated mid-session; item with no exercise (student may finish it); plan for a subject with zero lessons
