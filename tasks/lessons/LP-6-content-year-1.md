# LP-6 Content: Year 1 lesson plans (English and Mathematics)

**Status (2026-12-10):** Todo. Needs LP-1. LP-7 to LP-11 (Years 2–6) copy this file with the year changed.

## Goal
A full `LessonPlan` for each Year 1 step: 6 English and 8 Mathematics lessons, written for AetherLearn, aligned to v9.0.

## Scope
- `lib/curriculum/plans/english-1.ts`, `maths-1.ts`, keyed by step code (`stepsFor(ALL_STEPS, "ENGLISH", 1)`, `stepsFor(ALL_STEPS, "MATHEMATICS", 1)`; check the subject type in `skill-map.ts`).
- Per plan: objective in the student's words ("I can …"), 2–3 success criteria, new words, a 5-minute warm-up that revises
  the step before, explicit teaching with 2–3 worked examples, guided practice (3–4 items), independent practice (6–8 items),
  a fast-finisher, a support note for a student who is stuck, resources found in any centre (counters, ten frames, mini
  whiteboards, the reading passage for the year).
- Concrete → pictorial → abstract in Mathematics; in English, model → share → independent ("I do, we do, you do").
- A review checklist in the PR body for the teacher (accuracy, year fit, wording, Australian context).

## Acceptance
- All 14 Year 1 steps have a plan that parses; each worked example's answer checked by a test where it is numeric.
- The Year 1 reading passage is used by at least two English plans.

## Tests
- Negative: no plan uses US spelling from a short list (color, center, math, …); no answer-key text in `studentView`.
- Positive: 14 plans, one per step, each parses; numeric worked answers recomputed and equal.
- Edge: Year 1 steps in Maths with generated variants: the plan's examples are not the Quick Check's own questions.
