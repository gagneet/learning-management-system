# OPS-3 Playwright E2E against the demo database

**Status (2026-12-11):** Todo, unblocked. Owner, 2026-12-11: no separate database for now; experiments and the demo run on
this server's database (`lms_production`, demo data only). Every release since 2.0.0-beta.6 says "Playwright E2E not run".

## Scope
- In a worktree outside the repo with its own `npm ci` (a symlinked `node_modules` breaks `next dev`, and the main
  checkout's `.next` is the live build): source `.env.production`, dev server on port 3004 with
  `NEXTAUTH_URL=http://localhost:3004`.
- Re-seed first (live-session specs depend on seed time), `npx playwright test`, then re-seed again so the demo is clean.
- Fix or update every failing spec (most were written before the redesign and review 2).
- Guard in `playwright.config.ts`: refuse to start when the database has any centre that is not a demo centre
  (reuse `seedGuard` from `prisma/seed-guard.ts`), so E2E can never run once real data is in.
- GD-4 screenshots come from the same run.

## Acceptance
- Whole suite green; the release checklist says "E2E run" with the counts.

## Tests
- Negative: the guard stops a run when one centre has no `demo: true`.
- Positive: the full suite passes.
- Edge: login rate limit (nginx 20/min is not in front of :3004, but the app's own limits are); specs share one seeded room.
