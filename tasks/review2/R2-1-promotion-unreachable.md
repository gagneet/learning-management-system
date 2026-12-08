# R2-1: No student can reach a level test (todo, P1)

**Seen**
- Every student, in every band: "5 of 25 lessons mastered · 20 lessons, then the promotion test", and on the same page "All 6
  lessons on this level", "Next: lesson 6". After lesson 6 there is nothing to do and 19 lessons still "to go".
- Admin → Assessment Levels → a level: "Lesson coverage EN 6/25, MA 6/25, SC 6/25 … 19 more lessons needed to complete this level".
  Promotion tests: 0 on eight of nine levels (one test, at Year 3).
- Supervisor: "Ready to promote 0", "Promotion overdue 0", "Level tests per week" flat at zero except one seeded pass.
- Parent (Jane, Numeracy): "4 / 25 lessons · 21 lessons to the next level test" where three of the four are marked 57%, 59% and
  61% with "Needs another go at this lesson."

**Cause (checked in code)**
- `refreshLessonProgress()` in `lib/academic/lesson-progress.ts`: `completedCount >= 25` makes a placement ready. The number is a
  literal there and a constant `LESSONS_PER_LEVEL = 25` in three more files (`lib/student-home.ts`, `lib/parent-overview.ts`,
  `lib/tutor-students.ts`): one concept, four owners.
- It counts lessons whose completion is MARKED or COMPLETED, whatever the score. The wrap-up has a pass mark (WF-3g); lesson
  mastery does not use it, so "mastered" includes lessons the marker said to repeat.
- The platform curriculum has 6 lessons per subject per level and almost no promotion tests.

**Decisions needed**
1. What makes a student ready: all the lessons the level actually has, or a fixed number? (Recommended: every active lesson of
   the level for that subject and centre, via `lib/academic/curriculum.ts`, so a level with 6 lessons needs 6.)
2. Does a lesson count only at or above the pass mark (`mastery` in Centre Settings), with "needs another go" below it?
3. A level with no promotion test: block promotion and tell the centre, or let the tutor promote on the wrap-up outcome alone?

**Scope**: one owner for the rule (`lib/academic/promotion-readiness.ts`: lessons required, lessons mastered, ready), used by
`refreshLessonProgress`, student Home / map / awards, parent overview and levels, tutor students, supervisor KPIs and risk;
a curriculum check on Assessment Levels ("no promotion test", "fewer lessons than required"); seed: a promotion test per level.

**Acceptance**
- No screen promises a test after more lessons than the level has
- A student who has mastered every lesson of the level is "Ready for the level test" and appears in the supervisor's "Ready to promote"
- A lesson marked below the pass mark is "needs another go", not mastered, for student, parent and tutor alike
- Assessment Levels flags each level and subject that cannot be completed (no test, or no lessons)
- One constant or function answers "how many lessons"; the three copies and the literal are gone

**Tests** (write first)
- Negative: 5 of 6 mastered → not ready; 6 marked but one below the pass mark → not ready; a level with no lessons never reads "0 of 0, ready"
- Positive: 6 of 6 at or above the pass mark → ready, status PROMOTION_PENDING, counted on the supervisor overview
- Edge: a centre lesson that replaces a platform lesson counts once (kept from today's code); a lesson added to the level after
  a student became ready; completions from before a promotion do not count at the new level

**Why P1**: promotion is the product's core loop ("place by ability, move up on mastery"), and on the live site it cannot happen
without a seed or a manual database change.
