# LP-10 Content: Year 5 lesson plans (English and Mathematics)

**Status (2026-12-10):** Done (2.4.0, PR #168). Copies [LP-6](LP-6-content-year-1.md) with the year changed.

## Goal
A full `LessonPlan` for each Year 5 step: 6 English and 8 Mathematics lessons, written for AetherLearn, aligned to v9.0.

## Scope
- `lib/curriculum/plans/english-5.ts`, `maths-5.ts`, keyed by step code (`stepsFor(ALL_STEPS, "ENGLISH", 5)`,
  `stepsFor(ALL_STEPS, "MATHEMATICS", 5)`), spread into `PLATFORM_PLANS`.
- Per plan: objective in the student's words ("I can …"), 2–3 success criteria, new words, a 5-minute warm-up that revises
  the step before, explicit teaching with 3 worked examples, guided practice (4 items), independent practice (8 items), a
  fast finisher, a support note for a student who is stuck, resources found in any centre (MAB, square tiles, fraction
  strips, a geared clock, a local timetable, a thesaurus, the Year 5 passage).
- 45-minute lessons (`lessonMinutes(5)`): warm-up 5, teach 12, guided 10, independent 13, Quick Check 5.
- Concrete → pictorial → abstract in Mathematics; in English, "I do, we do, you do".
- A review checklist in the PR body for the teacher (accuracy, year fit, wording, Australian context).

## Acceptance
- All 14 Year 5 steps have a plan that parses; each numeric worked answer shows the number sentence that gives it.
- The Year 5 reading passage (the Wattle Street garden, `EN-COMP-5A`) is read by at least two English plans (four do:
  GRAM, PUNC, COMP, DEVICE).

## Built
- "Year 5 (LP-10)" block in `tests/api/lesson-plan-content.test.ts`; the general block checks every registered plan.
- Concrete materials for Year 5 are MAB, tiles, fraction strips, coins and a geared clock, so the Year 5 block's concrete
  pattern adds `mab|tile|strip|clock` to Year 1's.
- Warm-ups revise the Year 4 step below where the topic has one. Where it has none: MA-DEC-5A revises Year 4 tenths and
  hundredths (MA-PV-4A), MA-DEC-5B revises MA-FRAC-5A (taught just before), EN-DEVICE-5A revises EN-COMP-5A.
- Remainders are written in words ("8 remainder 3 (7 × 8 + 3 = 59)"), never "= 8 r 3", which the checker would read as
  a false sentence.
- Found while writing: the number-sentence checker skips a sentence followed straight by a full stop ("3 × 6 = 18.").
  Such sentences in these plans were checked by hand; a numeric worked answer carries its sentence in brackets so the
  test sees it.

## Tests
- Negative: no US spelling from the list; no answer-key text in `studentView`.
- Positive: 14 plans, one per step, each parses; numeric worked answers recomputed and equal.
- Edge: no prompt repeats a Quick Check or Practice Sheet question (variants 0–6).
