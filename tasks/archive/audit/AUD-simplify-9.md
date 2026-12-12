# AUD-simplify-9: test-suite health (M8, M9)

Status: In review: PR #262

## Goal
Tests fail when the code or the seed breaks, instead of passing on their own copies or skipping.

## Findings (tasks/archive/audit/reports/simplify.md)
- **M8** (confirmed): `tests/db/assessment-schema.test.ts` asserted fields on object literals it built itself, plus local
  copies of the age-gap rule, an 80 % readiness rule the app no longer uses (R2-1: every lesson mastered) and a lesson
  state machine. `tests/db/assessment-phase3.test.ts` re-declared `ageGap`/`ageBand`, a `classifyOutcome` with a
  BORDERLINE outcome the app never gives (`outcomeFor` has three), a CSV builder copied from `AssessmentGridClient.tsx`,
  band counts over its own literal and an age-level table checked against itself.
- **M9** (confirmed, 46 conditional skips): seed-backed preconditions, including the cross-centre and cross-tutor checks,
  skipped instead of failing.

## Scope
- Delete `assessment-schema.test.ts`. Phase3 imports `ageGap`/`ageBand` (`lib/assessment-grid.ts`) and `outcomeFor`
  (`lib/academic/promotion-attempt.ts`); the self-checks go. Edge cases of both rules are already in
  `tests/api/assessment-grid.test.ts` and `tests/api/paper-level-test.test.ts`.
- 41 skips become `expect(fixture, "seed must …")`: help-inbox, help-requests, tutoring-workspace, tutoring-console,
  tutoring-paper, tutoring-presence, tutoring-consent, centre-time, navigation-wayfinding, student-features,
  marking-queue, ux-cards (first), a11y-focus, assessment-api.
- 5 skips stay, the data is optional or depends on other specs: video sessions (video not configured), ux-cards
  secondary action and external meeting link, help-inbox "teacher2 has open requests" (other specs open requests),
  a11y help detail (student@ is not always the seeded "help" student).
- Not done: L11 (shared `asRole`/`jsonRequest` helper). The report says migrate files when touched; a helper with no
  callers would be dead code.

## Tests
- neg: break `ageBand` in lib (e.g. SLIGHTLY_BELOW from −1.5) → phase3 fails (checked: 2 failed).
- pos: `npx vitest run` green; E2E green on a fresh seed (not run here: no database).
- edge: a seed without a second centre → help-inbox "a supervisor sees none of another centre's requests" fails with
  "seed must provide a second centre" instead of skipping.
