# CUR-12 Science, Reading, Writing and STEM in the Skill Map

**Status (2026-12-10):** Done (2.4.0, PR #167).

## Goal
The Science, Reading and Writing lessons (6 per band) and STEM projects (5 per band) in `prisma/seed-level-exercises.ts`
become Skill Map steps with Australian Curriculum v9.0 codes, so lesson plans (LP-12, LP-13) can be written for them by
step code like English and Mathematics.

## Shape (smallest that works)
- These four subjects are taught in bands (Foundation–Year 2, Years 3–5, Years 6–8, Years 9–10): the same lesson is used at
  every level of its band. So one step per band lesson, aligned to the band. Its code carries the band's first year:
  `SC-BIO-FA`, `RD-COMP-3A`, `WR-PUNC-6A`, `ST-ENG-9A`. Prefixes: `SC` Science, `RD` Reading, `WR` Writing, `ST` STEM.
- The steps live in `lib/curriculum/bands.ts` as topic and codes per band lesson, in lesson order. Titles, goals and
  questions stay where they are (`prisma/seed-level-exercises.ts`); the seed joins the two by position.
- Science topics are ACARA's sub-strands (Biological, Chemical, Earth and space, Physical sciences; Science inquiry).
  Reading and Writing are English programs: their steps cite existing AC9 English codes. STEM projects cite the
  Science, Mathematics and Technologies (Design and Technologies, Digital Technologies) codes each project uses.
- `ac9-content.json` gains only the Science and Technologies codes the steps cite, copied unmodified from ACARA's
  "curriculum content" documents (CC BY 4.0, `AC9_ATTRIBUTION`).
- A band step cites codes from its band's years or the year either side (some content sits just outside a band, for
  example day and night is Year 6 in v9.0). Technologies codes are written for two-year bands (`AC9TDE4P01` = Years 3–4).
- Additive: existing lessons keep their lesson numbers, titles and exercises. The seed sets `skillStepId` and
  `curriculumCode` on them. No migration (the `TuitionSubject` values already exist). A re-seed brings the steps in.

## Out of scope
- Showing these steps on the tutor Skill Map page, Practice Sheets, Starting Point Checks and Level Tests (they stay
  English and Mathematics). Admin step editing (`PATCH /api/v1/skill-steps/[code]`) stays English and Mathematics.
- Lesson plans themselves (LP-12, LP-13).

## Acceptance
- Every band lesson of the four subjects has a step: 24 Science, 24 Reading, 24 Writing, 20 STEM.
- Every code a band step cites exists in the v9.0 data, is for the step's subject (STEM: Science, Mathematics or
  Technologies) and fits its band.
- The seed writes `SkillNode`/`SkillStep` rows for them and links each band lesson at every level of the band.
- `platformPlanErrors` accepts a plan keyed by a band step code (checked against the band lesson's 45 minutes).

## Tests (`tests/api/skill-map-bands.test.ts`)
- Negative: a Science step citing a Mathematics code, or a code three years outside its band, fails the rule; an
  unknown code is not known; a plan for a band step code that does not exist fails `platformPlanErrors`.
- Positive: counts per subject and band match the seeded lessons; codes are unique; every code is known with ACARA's
  wording; Science step topics match the lesson's strand; a band lesson at Year 1 and Year 2 resolves to the same step.
- Edge: Technologies band codes (`AC9TDE2P02` covers Years 1–2), Year 10 codes (`AC9S10U01`), Foundation codes; the
  ±1 year tolerance; a STEM step citing codes from three learning areas.
