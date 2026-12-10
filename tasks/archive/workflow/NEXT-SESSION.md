# Next session (written 2026-12-08, after 2.1.0)


**Record only (archived 2026-12-10).** Items 2–4 are carried forward in `tasks/ops/` (OPS-1 security, OPS-3 E2E, OPS-4 email); item 5 became 2.2.0 (review 2).
Paste the prompt below into a new Claude Code session in `/home/gagneet/lms`.

---

## Prompt

```
State: 2.1.0 is released (tag v2.1.0, GitHub release); 2.0.0 before it. The workflow review (tasks/workflow/, WF-1 to WF-14) is done,
including WF-3g (flexible pass mark / time factor), WF-7b (Science), WF-10b (class schedules, room changes), WF-13b (sign-in,
.gitattributes), WF-14b/c (late / joining online, "Absent or late?"), WF-7c (Reading, Writing, STEM) and WF-10c
(seed clash test). Read first: CHANGELOG.md [2.1.0] and [2.0.0], tasks/README.md, tasks/workflow/README.md,
and docs/research/mobile-app-options.md (parents and supervisors on phones).
Fixes ship as 2.1.N, features as 2.N.0. Merge PRs with merge commits (merge_method=merge), not squash.

1. Security: GitHub reports Dependabot alerts on master (4 high at 2.0.0). Review them, update what is safe (mind the pins in
   CLAUDE.md: Tailwind 3, ESLint 9, TypeScript 6.0.x), one PR, release as 2.1.1.
2. Playwright E2E against a throwaway database (never .env, which is production). lms_user has no CREATEDB: ask me to create one
   as a superuser first. Then point DATABASE_URL at it, migrate reset + seed, run `npx playwright test` on a dev server on port
   3004 in a worktree outside the repo (never the main checkout), fix what fails, drop the database.
3. Small follow-ups: optionally a one-request server sign-in (~0.5 s; needs a matching rate-limit rule in config/nginx/lms
   deployed with it); the seed's video session stays SCHEDULED when the seed runs after 2 pm Sydney (shows as "never
   started"): decide whether it should be COMPLETED; three no-explicit-any warnings in prisma/seed.ts.
4. Email: session reports are emailed only when EMAIL_SERVER_HOST (+ _PORT/_USER/_PASSWORD, EMAIL_FROM) is set in
   .env.production. Ask me for the mail account if it is still unset.
5. Then the next feature line (2.2.0), my choice of: the mobile path from docs/research/mobile-app-options.md, scheduling
   (tasks/scheduling, SCH-1 to SCH-6), staff pay (tasks/staff-pay, PAY-1 to PAY-7) or gamification GAM-6.

For each slice: a tasks/<area>/<id>-<name>.md first (goal, changes, negative/positive/edge tests), TDD, strict TS, function lens
before editing helpers, featuretrace markers + regenerate maps/owners/lens/docs, CHANGELOG [Unreleased], docs/api-reference/api.md,
README. Verify with tsc, vitest (DATABASE_URL unset, so tests/db skips), lint (0 errors, no warnings in touched files) and next
build in the worktree. Open the PR with labels and the "Tutoring Core" milestone via REST, handle review comments (reply +
resolve), merge via REST PUT. On release: bump package.json/lock + CHANGELOG, tag the merge commit, GitHub release, deploy,
check https://lms.gagneet.com/api/health (it reports the version), remove worktrees and merged branches (local and remote).

Never run migrate, seed, dev or E2E against .env (it is production) without my consent. Don't run prettier --write.
.git/info/exclude anchors /reports/ and /research_notes/ to the repo root: keep it that way.
```
