# R2-1: No student can reach a level test (done in 2.1.1, P1)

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

**Decisions (made 2026-12-08)**
1. Ready = every active lesson of the level for that subject and centre (resolved through `lib/academic/curriculum.ts`).
2. A lesson is mastered only at or above the pass mark WF-3g resolves (organisation → centre → student, `masteryRulesFor`);
   below it is "needs another go".
3. A level with no promotion test does not block: the placement becomes ready; Assessment Levels and the supervisor overview
   flag "no test for this level".

**Checked against master (2.1.0) before starting**
- Confirmed: the literal in `refreshLessonProgress` and the three `LESSONS_PER_LEVEL = 25` copies, plus literals in
  `PATCH /api/v1/student-placements/[id]` (auto-ready at 25), `lib/tutoring/outcome-progress.ts` (`LAST_LESSON = 25`: an Advance
  on lesson 6 moved the placement to a lesson 7 that does not exist), the seed (`placementProgress` used the parent copy), and
  `/25` in seven screens (tutor assessment, report, promote, grid; supervisor class assessment; student lesson detail; Assessment Levels).
- 2.1.0 (WF-7c) gave every subject level lessons (Reading/Writing 6, STEM 4 per level), so "6 lessons" is not the only count:
  the rule counts whatever the level has.
- A completion with no score (the tutor's Advance in the wrap-up, `COMPLETED`) counts as mastered: the tutor applied the pass
  mark when choosing Advance (WF-3g `suggestOutcome`).
- "Ready" stays once set (`readyForPromotion` is sticky): a lesson added to the level later does not take it away.
- `lessonsCompleted` is stored and now means *mastered*; data counted on the old rule needs `npm run job:recountLessonProgress`
  once after deploy (writes to the live database: run only with the deploy).
- Not changed: the difficulty scale in `POST /api/v1/assessment-levels/[id]/lessons` ("30 to 100 across 25 lessons") is a
  difficulty formula, not a lesson count. The risk list's "lesson needs revision" still reads `NEEDS_REVISION` only.
- Placement: the rule lives in `lib/academic/promotion-readiness.ts` (pure) and `promotion-readiness-db.ts`; no existing owner
  (function lens: `refreshLessonProgress` had 3 callers; `LESSONS_PER_LEVEL` was a constant, not a function).

**Scope**: one owner for the rule (`lib/academic/promotion-readiness.ts`: lessons required, lessons mastered, ready), used by
`refreshLessonProgress`, student Home / map / awards, parent overview and levels, tutor students, supervisor overview;
a curriculum check on Assessment Levels ("No lessons", "No test for this level"). Seeding a promotion test per level moves to
R2-13 (seed content), so this PR changes no seed data beyond the readiness rule.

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
