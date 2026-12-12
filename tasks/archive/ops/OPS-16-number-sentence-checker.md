# OPS-16 Number-sentence check: a trailing full stop

**Status (2026-12-10):** Done (2.7.0, PR #194). Labels test, tutoring-core; milestone 6.

## Found
`tests/api/lesson-plan-content.test.ts` checks that every number sentence in a platform lesson plan is true. Its
pattern ended in `(?![\w.])`, so "7 + 5 = 12." (a sentence ending a sentence) never matched: 895 sentences were
checked, 75 were skipped.

## Scope
- End the pattern with `(?![\w]|\.\d)`: a full stop ends the sentence, a full stop then a digit is a decimal.
- Fix any plan content the stricter check exposes (maths true; remainders in words, never "= 8 r 3").
  Result: all 75 newly read sentences were already true, so no plan changed.

## Tests (the check's own tests)
- Positive: "So 7 + 5 = 12." is read and true; two sentences each ending in "." are both read.
- Negative: "So 7 + 5 = 13." is read and false; "17 ÷ 2 = 8 r 1." is false (remainders go in words).
- Edge: "1.5 + 1 = 2.5." keeps both decimals whole.
