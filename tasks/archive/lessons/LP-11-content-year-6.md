# LP-11 Content: Year 6 lesson plans (English and Mathematics)

**Status (2026-12-10):** Done (2.4.0, PR #165) (on 2.3.0). Copies [LP-6](LP-6-content-year-1.md) with the year changed.

## Goal
A full `LessonPlan` for each Year 6 step: 6 English and 8 Mathematics lessons, written for AetherLearn, aligned to v9.0.

## Scope
- `lib/curriculum/plans/english-6.ts`, `maths-6.ts`, keyed by step code (`stepsFor(ALL_STEPS, "ENGLISH", 6)`,
  `stepsFor(ALL_STEPS, "MATHEMATICS", 6)`), spread into `PLATFORM_PLANS` (`lib/curriculum/plans/index.ts`).
- Per plan: objective in the student's words ("I can …"), 2–3 success criteria, new words, a 5-minute warm-up that revises
  the step before, explicit teaching with 2–3 worked examples, guided practice (3–4 items), independent practice (6–8 items),
  a fast-finisher, a support note for a student who is stuck, resources found in any centre (counters, fraction strips,
  protractors, tape measures, mini whiteboards, the reading passage for the year).
- 45-minute lessons (`lessonMinutes(6)`): warm-up 5, teach 12, guided 10, independent 13, Quick Check 5.
- Concrete → pictorial → abstract in Mathematics; in English, model → share → independent ("I do, we do, you do").
- A review checklist in the PR body for the teacher (accuracy, year fit, wording, Australian context).

## Acceptance
- All 14 Year 6 steps have a plan that parses; each worked example's numeric answer shows its number sentence, re-done by the test.
- The Year 6 reading passage (Market Street, `EN-COMP-6A`) is used by at least two English plans (it is used by three:
  EN-GRAM-6A, EN-COMP-6A, EN-TEXT-6A).

## Built
- Checked by the general block of `tests/api/lesson-plan-content.test.ts` and its "Year 6 (LP-11)" block. The concrete and
  pictorial word lists in that block fit Year 6 materials (thermometer cards, tiles, fraction strips, coins, tape measures,
  protractors; drawings, bar models, grids).
- Warm-ups revise the ladder step below (Year 5, or Year 4 for angles and fact and opinion). `MA-INT-6A` has no step
  below, so its warm-up revises counting back on a number line; `MA-DEC-6B` revises `MA-DEC-6A`, taught just before.
- Number sentences never contain brackets or degree signs (the checker reads plain numbers only): a bracketed calculation
  is shown as its steps ("2 + 3 = 5, 5 × 4 = 20") and angles as "115° (180 − 65 = 115)".

## Tests
- Negative: no US spelling from the test's list ("feeling meter" was renamed "feeling scale"); no answer-key text in `studentView`.
- Positive: 14 plans, one per step, each parses; numeric worked answers recomputed and equal.
- Edge: Year 6 steps with generated variants (0–6): the plans' prompts are never a Quick Check or Practice Sheet question
  (for example squares are asked as "Find 9²." and never "What is 9 squared?").
