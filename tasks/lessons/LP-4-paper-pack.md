# LP-4 Paper lesson pack

**Status (2026-12-10):** Todo. Needs LP-1.

## Goal
For any lesson with a plan, print a pack: the tutor's one-page plan, a student worksheet in three tiers (getting there, on
track, stretch; 10–15 questions in all) and an answer key. Extends the Practice Sheet (CUR-11) rather than replacing it.

## Scope
- Worksheet questions come from the plan's guided and independent activities plus the step's generated variants
  (`lib/curriculum/skill-map.ts`), so Maths sheets differ each print when asked.
- Same print route and CSS as the Practice Sheet; the step code and QR stay on the sheet (`AL:SHEET:<code>`).
- Student copy and answer copy are separate prints; the answer copy is staff only.

## Acceptance
- Prints on A4 without cut-off at the browser's default margins; Foundation–Year 2 uses large type and space to write.

## Tests
- Negative: answer copy refused to students and parents.
- Positive: pack has plan, three tiers and key; QR text matches the step.
- Edge: English steps with fixed questions repeat nothing within one sheet; a plan with no independent activity still prints.
