# LP-3 The online lesson for the student

**Status (2026-12-10):** Done (2.4.0, PR #169). Needs LP-1.

Built as: page `/dashboard/student/lessons/[lessonId]` (`?item=` = the plan item it was opened from), reached from
**Learn the lesson** on the level lesson page and on the session's **Now** box; `GET/POST /api/v1/student-lessons/[lessonId]`;
screens and the Try one check in `lib/curriculum/student-lesson.ts`, access in `student-lesson-db.ts`. "Noted on the plan
item" = work-record events `LESSON_OPENED` / `LESSON_TRY_DONE` (activityId = plan item), shown in the tutor console's work
record; no schema change. Try one is the plan's first guided item: plan answers are written for tutors, so only a short
answer (a number, a word, a short sentence) is checked by the computer; any other answer is shown to compare against.
Access: a lesson at the student's current level in their centre, or one on their own plan item (a tutor may plan a lesson
from another level).

## Goal
Before a Quick Check, a student can open the lesson: **Learn** (the explanation and new words), **See it** (worked examples,
one at a time), **Try one** (one guided question with the hint flow from CUR-8), then the Quick Check as today. Shaped by
age band: 5–8 gets big type, one idea per screen and read-aloud; 14+ gets the dark teen shell and fewer screens.

## Scope
- Student lesson page under `app/dashboard/student/…` reached from the plan item and from the level page; reuse the exercise
  player shell and `ReadAloudButton` (already used for hints in 5–8 since 2.2.0) for the lesson text.
- Data from `studentView(plan)` (LP-1). No answer-key field before it is earned.
- Recording: opening the lesson and finishing **Try one** are noted on the plan item (for the tutor's console), not marked.

## Acceptance
- A student can skip straight to the Quick Check (the tutor may have taught it already).
- Nothing from the tutor-only parts of the plan reaches the browser (check the page payload).

## Tests
- Negative: a student not enrolled in that level cannot open it; payload contains no `support`, no unrevealed answers.
- Positive: Learn → See it → Try one → Quick Check in order; read-aloud button present in 5–8.
- Edge: a lesson with no plan goes straight to the Quick Check; a student whose session ended for them (`studentCanWork`)
  can read but not submit.
