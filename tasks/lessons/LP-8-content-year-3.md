# LP-8 Content: Year 3 lesson plans (English and Mathematics)

**Status (2026-12-10):** Done (2.5.0, PR #166). Copies LP-6 (`LP-6-content-year-1.md`) with the year changed.

## Goal
A full `LessonPlan` for each Year 3 step: 6 English and 8 Mathematics lessons, written for AetherLearn, aligned to v9.0.

## Scope
- `lib/curriculum/plans/english-3.ts`, `maths-3.ts`, keyed by step code (`stepsFor(ALL_STEPS, "ENGLISH", 3)`, `stepsFor(ALL_STEPS, "MATHEMATICS", 3)`), spread into `PLATFORM_PLANS`.
- Per plan: objective in the student's words ("I can …"), 3 success criteria, new words, a 5-minute warm-up that revises
  the step before, explicit teaching with 3 worked examples, guided practice (4 items), independent practice (8 items),
  a fast-finisher, a support note for a student who is stuck, resources found in any centre (MAB, counters, play money,
  rulers, scales, jugs, geared clocks, dice, mini whiteboards, the Year 3 reading passage).
- 45-minute lessons (`lessonMinutes(3)`): warm-up 5, teach 12, guided 10, independent 13, Quick Check 5.
- Concrete → pictorial → abstract in Mathematics; in English, model → share → independent ("I do, we do, you do").
- A review checklist in the PR body for the teacher (accuracy, year fit, wording, Australian context).

## Acceptance
- All 14 Year 3 steps have a plan that parses; each worked example's answer checked by a test where it is numeric.
- The Year 3 reading passage (wombats, `EN-COMP-3A`) is used by at least two English plans (it is used by four: GRAM,
  VOCAB, COMP, TEXT).

## Built
- Year 3 block "Year 3 (LP-8)" in `tests/api/lesson-plan-content.test.ts`, copied from Year 1. The concrete-example word
  list adds `ruler` and `clock` (Year 3 measures with rulers and reads geared clocks).
- Warm-ups revise the Year 2 step of the same topic where there is one (PV, ADD, MUL, FRAC, MONEY, TIME, SPELL, GRAM,
  PUNC, VOCAB, COMP); MEAS, CHANCE and TEXT have no Year 2 step, so they revise the step taught just before in Year 3.

## Tests
- Negative: no plan uses US spelling from the short list; no answer-key text in `studentView`.
- Positive: 14 plans, one per step, each parses; numeric worked answers recomputed and equal.
- Edge: Quick Check and Practice Sheet questions (variants 0–6) are not reused, including the generated Maths ones.
