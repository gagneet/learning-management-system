# OPS-9 Student screens say Level Test, not "promotion test"

**Status (2026-12-10):** Done (2.3.0, PR #157). Labels ux, bug; milestone 6 (Tutoring Core).

## Seen in the code (2026-12-10)
Confirmed, and wider than `lib/student-pages.ts`: the student Home (`lib/student-home.ts` next step, `lib/student-home-data.ts`
upcoming assessment, `MiddleHome`, `TeenHome`), **My Assessment** (`AssessmentView` description, `promotionText`) and the
rewards page (`lib/student-awards.ts`: "promotion test passed", "Pass the promotion test") all said "promotion test", while
`TERMS.levelTest` is "Level Test".

## Scope
- Every student-facing string reads `TERMS.levelTest`. Identifiers (`promotionNext`, `PROMOTION_PASSED`), staff screens
  (assessor **Promotion tests**, tutor and admin pages) and "Ready for promotion." are unchanged.
- Student guide: three lines.
- Not changed: parent screens (none say "promotion test" today).

## Tests
- `tests/api/level-test-wording.test.ts`: no student-facing source file (comments excluded) contains "promotion test";
  `promotionText` names the Level Test while it waits for marking (negative: other outcomes keep the level's next step).
- Updated expectations in `student-home`, `student-home-views`, `student-pages-views`.
