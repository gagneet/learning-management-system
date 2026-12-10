# OPS-3 Playwright E2E on a throwaway database

**Status (2026-12-10):** Todo. Every release since 2.0.0-beta.6 says "Playwright E2E not run".

## Before
`lms_user` has no CREATEDB. The owner creates the database as a superuser: `createdb -O lms_user lms_e2e`, and gives its URL
in the session. It never goes into `.env` (which is production).

## Scope
- In a worktree outside the repo with its own `npm ci` (a symlinked `node_modules` breaks `next dev`): `DATABASE_URL=<e2e>`,
  `npx prisma migrate reset --force`, seed, dev server on port 3004 with `NEXTAUTH_URL=http://localhost:3004`.
- `npx playwright test`; fix or update every failing spec (most were written before the redesign and review 2).
- Add a guard to `playwright.config.ts`: refuse to start when `DATABASE_URL` contains `lms_production`.
- Drop the database at the end, or keep it for GD-4 screenshots.

## Acceptance
- Whole suite green on the throwaway database; the release checklist says "E2E run" with the counts.

## Tests
- Negative: the guard stops a run pointed at production.
- Positive: the full suite passes.
- Edge: live-session specs depend on seed time: they re-seed or create their own session.
