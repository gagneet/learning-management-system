# Next session (written 2026-12-08, after 2.0.0-beta.9)

Paste the prompt below into a new Claude Code session in `/home/gagneet/lms`.

---

## Prompt

```
Continue the workflow review (tasks/workflow/). State: 2.0.0-beta.9 is live (WF-3c to WF-3f, WF-1, WF-5/13, WF-6/8, WF-7/11,
WF-10, WF-12, WF-14), deployed on a freshly reset and re-seeded database. Read first: tasks/workflow/README.md (the "Left after
2.0.0-beta.9" line), tasks/workflow/WF-3-end-of-session.md and docs/research/session-close-and-resume.md.

1. Ask me WF-3 decision 3 (one AskUserQuestion): keep the 80% pass mark and the 1.5x time factor fixed, or make them centre
   settings? Build the answer as one slice.
2. Run the Playwright E2E suite against a throwaway database (never .env, which is production): create one, point DATABASE_URL at it,
   migrate reset + seed, run `npx playwright test` on a dev server on port 3004 in a worktree (never the main checkout), fix what
   fails (tests or code), drop the database.
3. Then the leftovers in the README line, one PR each: WF-14 "late / joining online" options (needs a field on the absence),
   WF-10 class schedule generator (SCH-4) and room change on /mode, WF-7 Science content, WF-13 sign-in timing and .gitattributes.
4. Email: session reports are emailed only when EMAIL_SERVER_HOST (+ _PORT/_USER/_PASSWORD, EMAIL_FROM) is set in .env.production.
   Ask me for the mail account if it is still unset.

For each slice: write tasks/workflow/WF-x-<name>.md first (goal, changes, negative/positive/edge tests), TDD, strict TS, function
lens before editing helpers, featuretrace markers + regenerate maps/owners/lens/docs, CHANGELOG [Unreleased], api.md, README. Verify
with tsc, vitest (DATABASE_URL unset, so tests/db skips), lint (0 errors, no warnings in touched files) and next build in the
worktree. Open the PR with labels and the "Tutoring Core" milestone via REST, handle review comments (reply + resolve), merge via
REST PUT. On release: bump package.json/lock + CHANGELOG to the next 2.0.0-beta.N, tag the merge commit, deploy, check
https://lms.gagneet.com/api/health, remove worktrees.

Never run migrate, seed, dev or E2E against .env (it is production) without my consent. Don't run prettier --write.
.git/info/exclude anchors /reports/ and /research_notes/ to the repo root: keep it that way, or new folders called reports/
silently drop out of commits (it happened once, in #112).
```
