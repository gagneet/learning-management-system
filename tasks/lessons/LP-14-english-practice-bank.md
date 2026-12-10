# LP-14 English practice bank: questions apart from the Quick Check

**Status (2026-12-10):** In review: Foundation–Year 2 and the platform change (PR #192), then Years 3–6 and Years 7–10 (chained). Needs LP-4 (done in 2.4.0). Found while building LP-4.

## As built
- `StepDef.practice` (`lib/curriculum/skill-map.ts`); the banks live in `lib/curriculum/english-practice.ts` keyed by step
  code, given the step's hint by `english.ts`; `practiceProblems()` (in `english.ts`) is the content check.
- "The same question" = `questionKey()`: wording **and** option set (case, spacing and option order ignored). English
  stems repeat ("Which word is spelt correctly?") with different options; the pack's no-repeat rule uses the same key,
  so two such questions can share a sheet. A practice question may reuse a Quick Check stem with different options.
- `practiceSheetItems()` (`lib/curriculum/paper-pack.ts`) replaces the page's `sheetItems`. An English step with no bank
  yet prints a shorter sheet (never the Quick Check). While the bands were landing, the test's `WRITTEN_TO_YEAR` limited the content check; it now covers every English step.
- Not in scope, still open: English Starting Point Check forms A/B and the Level Test draw from the same four Quick Check
  questions (variants only reorder them).

## Problem
Each English step in `lib/curriculum/english.ts` has one fixed bank of four questions, and that bank is also the step's
Quick Check. Mathematics makes new numbers for each variant, so its practice never repeats the check. English cannot, so:
- the **Stretch** tier of the lesson pack (LP-4) prints the Quick Check questions the student is about to sit;
- the Practice Sheet does the same;
- a student who practises has already seen the Quick Check.

## Goal
Every English step gets a **practice bank** kept apart from its Quick Check, so practice and paper never give the check away.

## Scope
- A `practice` list on each English step (at least 6 questions, the same kinds and answer-key fields as the Quick Check:
  `hint` and `explanation` stay answer-key only, stripped by `publicQuestions()`).
- Lesson pack Stretch tier and the Practice Sheet take English questions from `practice`, never from the Quick Check bank.
  Mathematics is unchanged.
- Written as content, F–10, one PR per band if it is large (F–2, 3–6, 7–10), following `content-brief` rules: Australian
  spelling, v9.0 codes, no repeated question on one sheet.

## Acceptance
- No English pack or Practice Sheet contains a question that is in the step's Quick Check.
- Every English step has at least 6 practice questions that parse and grade with `checkOneAnswer`.

## Tests
- Negative: a practice question identical to a Quick Check question fails a content test; a step with fewer than 6 fails.
- Positive: the Stretch tier for an English step draws only from `practice`; Maths Stretch unchanged.
- Edge: a step whose practice bank is shorter than the tier asks for gives a shorter sheet, never a repeat.
