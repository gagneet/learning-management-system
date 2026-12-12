# OPS-3 Playwright E2E against the demo database

**Status:** Done (2.8.0, PR #216). Owner, 2026-12-11: no separate database for now; experiments and the demo run on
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

## Result (2026-12-11)

**E2E run: 527 passed, 0 failed, 0 skipped** (43 files, 2 workers, about 28 minutes against `next dev` on :3004). The
chromium project's 525 ran in one full run; the 2 `centre-settings` tests ran again after their spec was updated.

How to run it: `tests/README.md`, "Running the E2E suite on this server". Seed just before the run (the live rooms
end 60 and 90 minutes after the seed), and seed again afterwards.

- Guard: `globalSetup` in `playwright.config.ts` (`tests/helpers/demo-guard.ts`, reuses `seedGuard`); vitest
  `tests/api/e2e-guard.test.ts`. `SEED_ALLOW_REAL_DATA` does not override it.
- App bugs found and fixed (one commit each): Gray theme student teal below 4.5:1 on the home page; parent
  Sessions links 20 px tall on a tablet; the console focus panel put LessonPlanButton's `<dialog>` inside a `<p>`
  (hydration mismatch, React re-rendered the panel and lost a chosen paper-work photo).
- Specs out of date with R2-9/12/14, review 3, WF-11 and 2.7.0 were updated to the current screens; open help requests
  in specs now go on a session still to come (`closeHelpForEndedSessions` cancels the rest within a minute);
  `login()` marks the GD-3 guided tour seen (its modal blocked clicks, depending on which spec ran first).
- Edge seen: the live demo shares the database. During one run a visitor on lms.gagneet.com resolved the seeded live
  room's help requests and `demo-seed.spec.ts` failed; re-seed and run again. The app's own login has no rate limit
  (only forgot-password has), so 2 workers never tripped one.
