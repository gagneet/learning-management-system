# LP-7 Content: Year 2 lesson plans (English and Mathematics)

**Status (2026-12-10):** Done (2.4.0, PR #163). Copies [LP-6](LP-6-content-year-1.md) with the year changed.

## Goal
A full `LessonPlan` for each Year 2 step: 6 English and 8 Mathematics lessons, written for AetherLearn, aligned to v9.0.

## Scope
- `lib/curriculum/plans/english-2.ts`, `maths-2.ts`, keyed by step code (`stepsFor(ALL_STEPS, "ENGLISH", 2)`,
  `stepsFor(ALL_STEPS, "MATHEMATICS", 2)`), spread into `PLATFORM_PLANS` (`lib/curriculum/plans/index.ts`).
- Steps: Mathematics MA-PV-2A, MA-ADD-2A, MA-MUL-2A, MA-FRAC-2A, MA-MONEY-2A, MA-PAT-2A, MA-TIME-2A, MA-ANG-2A;
  English EN-PHON-2A, EN-SPELL-2A, EN-GRAM-2A, EN-PUNC-2A, EN-VOCAB-2A, EN-COMP-2A.
- Per plan: objective in the student's words ("I can …"), 2–3 success criteria, new words, a 5-minute warm-up that revises
  the step before, explicit teaching with 2–3 worked examples, guided practice (3–4 items), independent practice (6–8 items),
  a fast-finisher, a support note for a student who is stuck, resources found in any centre (counters, base-ten blocks,
  paper plate clocks, play money, mini whiteboards, the reading passage for the year). 30 minutes (`lessonMinutes(2)`).
- Concrete → pictorial → abstract in Mathematics; in English, model → share → independent ("I do, we do, you do").
- A review checklist in the PR body for the teacher (accuracy, year fit, wording, Australian context).

## Acceptance
- All 14 Year 2 steps have a plan that parses; each worked example's answer checked by a test where it is numeric.
- The Year 2 reading passage ("Jai and the puddles", EN-COMP-2A) is used by at least two English plans (it is used by three:
  EN-GRAM-2A, EN-VOCAB-2A, EN-COMP-2A).

## Built
- The general rules in `tests/api/lesson-plan-content.test.ts` run on these plans as soon as they are registered; the
  "Year 2 (LP-7)" block checks the Year 2 counts.
- Warm-ups revise the Year 1 step of the same topic where there is one; MA-FRAC-2A revises Year 1 equal groups (no Year 1
  fractions step) and MA-ANG-2A revises Foundation shapes (no Year 1 shapes step).
- MA-FRAC-2A teaches eighths by repeated halving in the fast finisher (AC9M2N03); MA-ANG-2A uses straight, curved and opposite
  (AC9M2SP01); EN-GRAM-2A keeps to the coordinating conjunctions and, but, so, or (AC9E2LA06).

## Tests
- Negative: no plan uses US spelling from the test's list; no answer-key text in `studentView`.
- Positive: 14 Year 2 plans, one per step, each parses within 30 minutes; numeric worked answers recomputed and equal.
- Edge: no prompt or worked example repeats a Quick Check or Practice Sheet question (variants 0–6).
