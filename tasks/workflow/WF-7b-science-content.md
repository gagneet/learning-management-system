# WF-7b: Science level lessons in the seed, and a clear planner flag for subjects with none

**Goal**
- Jane's Science placement (9.01, Year 4) had no level lessons, so her plan was "Tutor-led teaching", "Computer practice" and
  "Written work" with no lesson and no exercise. Seed real Science content so a Science plan has a lesson and an exercise
- Any subject that still has no lesson at a student's level is flagged in the planner by name and level, with what to do

**Changes**
- `prisma/seed-level-exercises.ts`: `SCIENCE` content in three bands (Foundation–Year 2, Years 3–5, Years 6–8), 6 lessons
  each, aligned to the Australian Curriculum Science strands (biological, chemical, earth and space, physical sciences,
  science inquiry). Each lesson has a title, strand, learning objectives and one auto-gradable multiple-choice exercise
  (3 questions, same `{ question, options }` / `{ questionIndex, answer }` format as English). `levelExercises("SCIENCE", …)`
- `prisma/seed.ts`: seeds 6 platform Science lessons (`centreId` NULL) per assessment age 5–13, with `strandArea` and
  `learningObjectives`, and their exercises with the English and Maths ones
- `lib/tutoring/plan.ts`: `noLessonWarning(placements, picked)`: the planner's warning text, "No Science lessons at
  9.01 · Year 4: …pick another subject above or add content". `PlanSessionForm` uses it (the warning existed since beta.6;
  only the wording and its home change)
- STEM: not seeded. It is project-based, integrated work with no level sequence; no seeded student is placed in it. A
  centre that places a student in STEM sees the planner flag until it adds its own lessons. Reading and Writing likewise

**Tests** (`tests/api/seed-level-exercises.test.ts`, `tests/api/tutoring-plan.test.ts`)
- Negative: a placement with no lesson → warning names the subject and level; not placed → the "not placed" text; a
  question whose key is wrong would fail the full-marks check
- Positive: every age 5–13 has ≥ 6 Science lessons with title, strand and objectives; every Science exercise grades full
  marks with its own key; the correct option is the one the content lists first (the rotation never moves the key off it);
  students never see the key
- Edge: options are unique per question (no ambiguous answers); answer positions vary (not always option 0); a student
  with a lesson → no warning; another subject with a lesson → the "pick another subject" hint
