# WEB-5 Try a question

**Status:** Done (2.4.0, PR #176) (base: #175's branch).

## Goal
A visitor picks a Year level (Foundation–Year 10) and English or Mathematics and answers one real Quick Check question.

## Scope
- `lib/marketing/sample-questions.ts`: for each subject and year, the first Quick Check item of the first step without a
  reading passage, through `stepExercise` → `publicQuestions` (no answer, hint or explanation reaches the page).
- Server action `checkSample(subject, year, answer)`: `checkOneAnswer`; right → the explanation; wrong → the hint.
- Small client component on the home page; result announced in an `aria-live` region.

## Tests (`tests/api/sample-questions.test.ts`)
- Negative: the page payload has no `answer`, `hint`, `explanation` keys; an unknown year or subject is refused.
- Positive: every year and subject has a question; a right answer returns the explanation.
- Edge: a wrong answer returns the hint, never the answer.
