# GD-4 Screenshots in the guides

**Status (2026-12-10):** Todo. Needs OPS-3 (a throwaway database for E2E).

## Goal
Each guide shows the screens it describes, taken from the current build with seeded demo data, so they never drift.

## Scope
- `tests/guides-screenshots.spec.ts` (Playwright): signs in as each demo account, visits the tour stops, saves
  `docs/user-guides/roles/img/<stop id>.png` at 1280 px and 390 px (phone).
- Run on demand (`npx playwright test tests/guides-screenshots.spec.ts`), not in the normal suite.
- Never against `.env` (production). Worktree outside the repo, dev server on port 3004.

## Acceptance
- Every tour stop has a desktop and a phone image; guides link them.

## Tests
- Negative: the spec refuses to run when `DATABASE_URL` names `lms_production`.
- Positive: images written for every stop id in both tour files.
- Edge: live-session stops depend on the seed time: re-seed right before the run.
