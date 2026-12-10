# LP-9 Content: Year 4 lesson plans (English and Mathematics)

**Status (2026-12-10):** Done (2.4.0, PR #164) (copies LP-6 with the year changed).

## Goal
A full `LessonPlan` for each Year 4 step: 6 English and 8 Mathematics lessons, written for AetherLearn, aligned to v9.0.

## Scope
- `lib/curriculum/plans/english-4.ts`, `maths-4.ts`, keyed by step code (`stepsFor(ALL_STEPS, "ENGLISH", 4)`,
  `stepsFor(ALL_STEPS, "MATHEMATICS", 4)`), spread into `PLATFORM_PLANS`.
- Per plan: objective in the student's words ("I can …"), 2–3 success criteria, new words, a 5-minute warm-up that revises
  the Year 3 step of the same topic (Year 2 for shapes, which has no Year 3 step), explicit teaching with 2–3 worked
  examples, guided practice (4 items), independent practice (6–8 items), a fast finisher, a support note, resources found
  in any centre (MAB, fraction strips, geared clocks, square tiles, a thesaurus, the Year 4 passage).
- 45-minute lesson (`lessonMinutes(4)`): warm-up 5, teach 12, guided 10, independent 13, Quick Check 5.
- Concrete → pictorial → abstract in Mathematics; in English, "I do, we do, you do".
- A review checklist in the PR body for the teacher (accuracy, year fit, wording, Australian context).

## Acceptance
- All 14 Year 4 steps have a plan that parses; each numeric worked answer shows the number sentence that gives it.
- The Year 4 reading passage (the frogs and the dry creek, `EN-COMP-4A`) is read by at least two English plans: it is read
  by three (complex sentences, synonyms and antonyms, cause and effect).

## Tests
`tests/api/lesson-plan-content.test.ts`, block "Year 4 (LP-9)", plus the general block that runs on every plan.
- Negative: no US spelling from the list; no answer-key text in `studentView`; no Quick Check question (variants 0–6) reused.
- Positive: 14 plans, one per step, each parses within 45 minutes; every number sentence is true.
- Edge: decimals (0.3 × 100 = 30) and durations across midday are checked as sentences; times (1:35 pm) and fractions
  (3/4) are not read as sentences, so their answers carry the minutes or the multiplications instead.
