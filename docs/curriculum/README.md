# Skill Map and curriculum

The Skill Map is the platform curriculum for English and Mathematics, Foundation to Year 10, and (since CUR-12) the
band lessons of Science, Reading, Writing and STEM. It is global (not centre-scoped), original to AetherLearn, and aligned
to the Australian Curriculum, Version 9.0.

Featuretrace tag: `skill-map`. Tests: `tests/api/skill-map.test.ts`, `tests/api/skill-map-bands.test.ts`, `tests/api/seed-curriculum.test.ts`.

## Names

All names live in `lib/curriculum/terms.ts` (`TERMS`); screens and seeds read them from there, so a rename is one edit.

| Name | Meaning | Code example |
|---|---|---|
| Skill Map | The whole tree of what can be learned in a subject | |
| Strand | Top of the tree; same names as the Australian Curriculum strands | `MA-NUM` |
| Topic | A run of related skills that climbs across years | `MA-FRAC` |
| Step | One rung of a topic: a single teachable skill, aligned to one school year | `MA-FRAC-4A` |
| Ladder | A topic's steps in order, lowest year first | |
| Level | Where a student is working in a subject (the existing scale: 5.01 … 15.01) | |
| Aligned year | The school year a step or level lines up with. "Year" never means a student's level | |
| Quick Check | The four-question on-screen practice that belongs to a step | |
| Starting Point Check | The short mixed paper that finds where a new student should begin; Forms A and B | `SPC-MA-4-A` |
| Level Test | The test at the end of a level | `LT-EN-7` |
| Practice Sheet | A printed sheet for a step, with its code and QR | `AL:SHEET:MA-FRAC-4A` (QR text) |
| Listen-in Check | A check the tutor scores while the student answers aloud | `LI-EN-F-LETTERS` |
| Worked solution | The worked answer a tutor can open for any question | |

Step code: subject (`MA`, `EN`, `SC`, `RD`, `WR`, `ST`), topic, aligned year (`F`, `1`–`10`), then `A`, `B`… within
that year. A band step (Science, Reading, Writing, STEM) uses its band's first year: `SC-BIO-FA`, `RD-COMP-3A`.

## What exists

| | English | Mathematics |
|---|---|---|
| Strands | 3 (Language, Literature, Literacy) | 6 (Number, Algebra, Measurement, Space, Statistics, Probability) |
| Topics | 8 | 18 |
| Steps | 66 (6 per year) | 89 (8 per year, 9 in Year 7) |
| Questions | 4 authored per step, with a hint and an explanation | 4 generated per step and variant, with a hint and a worked solution |
| Reading passages | 11 (one per year), written for AetherLearn | |

From these the seed makes, for each of the 11 levels: one lesson per step with a Quick Check, a Level Test per subject
(22), and a Starting Point Check in two forms per subject (44). Science, Reading and Writing have 6 lessons per band
and STEM 5 projects per band, in four bands (Foundation–Year 2, Years 3–5, Years 6–8, Years 9–10), from
`prisma/seed-level-exercises.ts`.

## Band subjects: Science, Reading, Writing, STEM (CUR-12)

These are taught in bands: the same lessons at every level of a band. Each band lesson is one Skill Map step.

| | Science | Reading | Writing | STEM |
|---|---|---|---|---|
| Steps | 24 (6 per band) | 24 | 24 | 20 (5 per band) |
| Topics | ACARA's sub-strands: Biological, Chemical, Earth and space, Physical sciences; Science inquiry | Word knowledge, Fluency, Comprehension, Analysing texts, Vocabulary, Literature | Sentences and grammar, Punctuation, Spelling, Text types, Imaginative writing, Editing | Design and engineering, Investigating with data, Digital solutions |
| Codes | Science (`AC9S…`) | English (`AC9E…`) | English | Science, Mathematics and Technologies (`AC9TDE…`, `AC9TDI…`) |

- Topic and codes per lesson: `lib/curriculum/bands.ts` (`BAND_MAP`, in lesson order). Titles, objectives and questions
  stay in `prisma/seed-level-exercises.ts`; the seed joins them by position, so the two lists must stay in step (the test
  checks the counts). The step's title is the lesson title; its goal is the lesson objectives.
- `SkillStep.yearLevel` is the band's first year; every level of the band links its lesson of that number to the step
  (`bandStepFor`), and the lesson's `curriculumCode` is the step's first code.
- A band step cites codes from its band's years or the year either side (`bandCodeProblem`); for example day and night is
  Year 6 in v9.0 but taught in Years 3–5. Technologies codes are written for two years: `AC9TDE4P01` is Years 3–4.
- Lesson plans for band steps are keyed by step code like the others and must fit the band lesson's 45 minutes
  (`BAND_LESSON_MINUTES`).
- Not on the tutor Skill Map page, Practice Sheets, Starting Point Checks, Level Tests or admin step editing yet: those
  stay English and Mathematics.

## Lesson plans

A lesson plan is what a tutor teaches a step's lesson from (featuretrace tag `lesson-plans`; slices in
[tasks/lessons/](../../tasks/lessons/README.md)).

- Shape: `LessonPlan` in `lib/curriculum/lesson-plan.ts`, version 1. Checked by `parseLessonPlan(json, estimatedMinutes)`.
  The exit check is the step's Quick Check, by reference; the plan never copies its questions.
- Platform plans are code: `lib/curriculum/plans/<english|maths>-<year>.ts`, each a `Record<stepCode, LessonPlan>`,
  gathered in `plans/index.ts` (`PLATFORM_PLANS`). The seed writes them to `AgeAssessmentLesson.contentData.lessonPlan`.
- Reading a plan: `lessonPlanOf(row)` on the row `resolveLessons` chose. A platform lesson reads its step's plan from code
  first (new content is live without a re-seed); a centre copy reads only its own stored plan. A switched-off step has none.
- Students get `studentView(plan)`: no support note, no practice answers, worked-example answers only once revealed.
- `contentData` may hold other keys; write a plan with `withPlan(contentData, plan)` so they are kept.

### Writing a year's plans

Example: `lib/curriculum/plans/maths-1.ts` and `english-1.ts` (Year 1, LP-6). For another year, add
`plans/maths-<year>.ts` and `plans/english-<year>.ts` the same way and spread them into `PLATFORM_PLANS`.

- One plan per step of the year, keyed by step code (`stepsFor(ALL_STEPS, subject, year)`). Minutes add up to no more
  than the lesson's time: 30 for Foundation–Year 2, 45 from Year 3 (`lessonMinutes`).
- Objective as "I can …"; 2–3 success criteria; new words; a 5-minute warm-up that revises the step before; 2–3 worked
  examples; 3–4 guided and 6–8 independent items; a fast finisher; a support note; resources any centre has.
- Mathematics: worked example 1 uses objects (counters, MAB, coins…), 2 a drawing (number line, diagram), 3 numbers
  only. Every calculation's answer carries its number sentence: `"13 (8 + 5 = 13)"`. Use + − × ÷ and `=`; fractions
  as 3/4 and times as 3:15 are not read as sentences.
- English: "I do: …" worked examples, guided titled "We do: …", independent titled "You do". Set `passageStep` to the
  year's passage step (for example `EN-COMP-1A`) on plans that read it.
- Original writing, Australian English and contexts. Never reuse a Quick Check or Practice Sheet question.
- `tests/api/lesson-plan-content.test.ts` checks every registered plan: it parses, every number sentence is true, a
  numeric worked answer shows its sentence, no US spelling from its list, no answers in `studentView`, no Quick Check
  question reused. Copy its "Year 1 (LP-6)" block for the year's own counts.

## Where things are

| File | Holds |
|---|---|
| `lib/curriculum/terms.ts` | Names and code builders |
| `lib/curriculum/ac9-content.json`, `ac9.ts` | ACARA's 521 content descriptions for Mathematics and English F–10 and the 65 Science and Technologies codes band steps cite, by code; attribution text |
| `lib/curriculum/bands.ts` | Science, Reading, Writing and STEM band steps: topics and codes per lesson, `bandStepFor`, `bandCodeProblem` |
| `lib/curriculum/skill-map.ts` | Types, seeded generator, `stepsFor`, `ladder`, `stepExercise` |
| `lib/curriculum/maths.ts`, `english.ts` | Strands, topics and steps with their questions |
| `lib/curriculum/papers.ts` | `startingPointCheck`, `levelTest`, `scoreStartingPoint` |
| `lib/curriculum/listen-in.ts` | The nine Listen-in Checks and `scoreListenIn` |
| `lib/curriculum/check-results.ts` | `gradeCheck`, `startYear`, `placeFromCheck`: marking a sitting and placing from it |
| `lib/curriculum/step-store.ts` | `effectiveSteps` (code steps with the admin's stored wording), `validateStepEdit` |
| `app/api/v1/skill-checks`, `app/api/v1/skill-steps/[code]` | Record a check (staff of the student's centre); edit a step (platform admin) |
| `app/dashboard/tutor/students/[studentId]/checks` | Give a Starting Point Check or Listen-in Check on screen; past results |
| `app/admin/skill-map` | Platform admin's step editor |
| `prisma/seed-skill-tutors.ts` | Demo intake: two subject tutors, eleven students, their sittings, placements and groups |
| `prisma/seed-curriculum.ts` | Writes `SkillNode`, `SkillStep`, `StartingPointCheck`, Level Tests; gives the seed its English and Maths lessons and exercises |
| `app/dashboard/tutor/skill-map/page.tsx` | Tutor Skill Map: steps, Quick Checks with worked solutions, papers to print (tutor and student copies) |

Schema: `SkillNode` (strand or topic), `SkillStep`, `StartingPointCheck`, `AgeAssessmentLesson.skillStepId`,
`SkillCheckResult` (one sitting of a check; centre-scoped) and `ExerciseAttempt.itemSupport` (wrong tries and
"answer shown" per question). Migrations `20261209150000_skill_map` and `20261209160000_skill_checks` add tables,
enums and nullable columns only; nothing is rewritten.

## Checks and placement

- A Starting Point Check is answered on screen from Student → Checks. The page holds no key; `POST /api/v1/skill-checks`
  marks it. "Save, mark and set the level" places the student at the year the score points to (the year below under 40%),
  but only when they have no level in that subject. A placed student keeps their level; moving them is the promote flow.
- A Listen-in Check under 80% names its step as the one to teach. These lists are not normed: no reading age is given.
- Every sitting is kept (`SkillCheckResult`); a second sitting uses Form B.

## Help after a wrong try (R2-8)

The check route counts wrong tries per question. Try one returns the author's hint, try two a different strategy
message, and the last try (three; fewer when a multiple-choice question would run out of options) returns the answer
with its worked solution and marks the question "shown". Text in a number box is not a try. Scores are unchanged; the
wrap-up shows the tutor how many answers were shown.

## Rules the tests hold

- Every step cites at least one v9.0 code that exists in ACARA's list, for the step's own year and subject.
- Every year has 5 to 10 lessons in every subject, STEM included.
- Every Science, Reading, Writing and STEM band lesson has a step, and its codes are real v9.0 codes of the subject's learning areas within its band or the year either side.
- A step's questions are all multiple choice or all numeric; each grades full marks with its own key and zero for wrong or blank answers.
- `publicQuestions()` removes `hint` and `explanation` as well as the key, so students never receive them.
- Level Test questions carry no hint or explanation (the student route removes `correctAnswer` only), and numeric ones have whole-number answers (the marker compares text).
- Maths variants differ; the same variant is always the same questions.

## Adding or changing a step

1. Add it to `MATHS_STEPS` or `ENGLISH_STEPS` in teaching order for its year (position is the lesson number).
2. Give it codes from `ac9-content.json` for that year. Run `npx vitest run tests/api/skill-map.test.ts`.
3. Re-seed. Lessons, the Quick Check, both check forms and the Level Test follow from the step.

## Sources and licence

- Content descriptions: © ACARA, Australian Curriculum Version 9.0, used unmodified under CC BY 4.0. Taken from ACARA's
  "Mathematics F–10 sequence of content" and "English F–6 / 7–10 sequence of content" documents on 2026-12-08, and the
  Science, Design and Technologies and Digital Technologies "curriculum content" documents (F–6 and 7–10) on 2026-12-10. Show
  `AC9_ATTRIBUTION` wherever a description is displayed. ACARA does not endorse this product.
- ACARA's Mathematics sequence document prints one Year 5 code as `AC9M5N010`; it is stored here as `AC9M5N10`.
  `AC9M7N04` does not appear in that document and is not used.
- State syllabuses (for example NSW and Victoria) adapt Version 9.0 with their own codes. The map is aligned to the
  national curriculum only.
- Lessons, questions, passages and worked solutions are AetherLearn's own. No third-party worksheet, test or scale is
  reproduced, and no reading age or spelling age is reported from these papers: they are not normed.

## Before using with students

The content was written in one pass and checked by tests for structure, keys and arithmetic. It has not been reviewed
by a teacher. Have one read each year's steps and questions before a centre relies on them.
