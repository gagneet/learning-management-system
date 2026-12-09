# Next session (written 2026-12-09, after review 2)

**Done (2026-12-09)**: every slice below shipped: R2-1, R2-2, R2-3, R2-7, R2-10, R2-14 in 2.1.1 and R2-4, R2-5a/b/c, R2-6,
R2-8 (rest), R2-9, R2-11, R2-12, R2-13 in 2.2.0 (PRs #129–#144). 2.2.0 is deployed with migrations and a fresh seed. The prompt
below is kept as a record; it is not the next task.

Paste the prompt below into a new Claude Code session in `/home/gagneet/lms` (after `git pull`, so `tasks/review2/` is there).

---

## Prompt

```
State: 2.0.0 is live. A second all-roles review on 2026-12-09 logged 14 slices in tasks/review2/ (R2-1 to R2-14); none is
started. Read first, in this order: tasks/review2/README.md, then the slice file you are about to work on, CLAUDE.md, and
tasks/workflow/NEXT-SESSION.md (its last paragraph of rules still applies). The slice files say what was seen on the live site
and what was checked in the code; treat "Seen" as a report to reproduce, not as proof: confirm each cause in the code before
changing anything, and if a finding is wrong, say so in the slice file and skip it.

Work in this order, one PR per slice (R2-5 is three PRs: 5a, 5b, 5c):
  Release 2.1.1 (fixes; was "2.0.1" before 2.1.0 shipped):  R2-1, R2-3, R2-2, R2-7, R2-10, R2-14
  Release 2.2.0 (features and seed; was "2.1.0"):  R2-5a, R2-5b, R2-5c, R2-6, R2-11, R2-13, R2-8, R2-4, R2-9, R2-12
R2-11 and the promotion-test part of R2-13 need R2-1 merged first. R2-6 needs R2-1's "mastered" rule.

Decisions already made (do not ask again):
- R2-1: a student is ready when every active lesson of the level for that subject and centre is mastered (resolved through
  lib/academic/curriculum.ts), not a fixed 25. A lesson is mastered only at or above the pass mark that WF-3g resolves
  (organisation / centre / tutor); below it is "needs another go". A level with no promotion test does not block: the placement
  becomes ready, and Assessment Levels and the supervisor overview flag "no test for this level".
- R2-3: do not store OVERDUE; derive it from due date, balance and the centre's day in one function, and use it everywhere.
- R2-6: one name, "Mastery points"; level is always computed from points.
Decisions taken 2026-12-09 (were open; do not ask again):
- R2-5: one account per role (as today).
- R2-4: the school year is recorded at enrolment.
- R2-6: a badge already awarded is kept when moderation later changes the mark.
- R2-8: three wrong tries before the worked answer (shipped in CUR-8, PR #128).

First task of the session, before R2-1: R2-11 says the assessor's Home tile ("4 in the queue, 1 past SLA") disagrees with the
queue page (0). Find both queries and write the cause into R2-11-assessor-demo.md. Read-only.

For each slice: update its tasks/review2/<id>-<name>.md first if the code shows something different (goal, changes,
negative/positive/edge tests), then TDD (failing test first; vitest in tests/api or tests/db), strict TS with no `any`,
function lens before writing a helper or editing a function you did not write (R2-1 removes four copies of one rule: run
`.venv-repolens/bin/repolens lens --lookup LESSONS_PER_LEVEL` and `--lookup refreshLessonProgress` first), featuretrace markers
on any 3+ file chain and regenerate maps/owners/lens/docs, CHANGELOG [Unreleased], docs/api-reference/api.md for any new or
changed route, README where behaviour a user sees changes. Schema changes (R2-4 term dates, R2-5, R2-8 attempts) go through
`npm run db:migrate:dev` against a throwaway database only, with the migration committed; write the migration so it is safe on
the live data (additive, defaults, no drops).

Verify every PR in a worktree outside the repo (never the main checkout): tsc, `npx vitest run` (DATABASE_URL unset, so
tests/db skips), `npm run lint` (0 errors, no warnings in touched files), `npm run build`. Open the PR with labels and the
milestone via REST, handle review comments (reply + resolve), merge via REST PUT. When the last slice of a release is merged:
mark its slices done in tasks/review2/README.md and tasks/README.md, bump package.json/lock + CHANGELOG, tag the merge commit,
GitHub release, then STOP and ask me before deploying. After I say yes: ./scripts/build-and-deploy.sh, check
https://lms.gagneet.com/api/health reports the new version, remove worktrees and merged branches (local and remote).

Hard rules:
- Never run migrate, seed, dev or E2E against .env (it is production) without my consent. Production migrations run only as
  part of a deploy I approved. Seed changes (R2-11, R2-13, parts of R2-1/R2-6) are code only: do not re-seed the live database;
  tell me when a re-seed would be needed to see the change and what it would wipe.
- Don't run prettier --write. .git/info/exclude anchors /reports/ and /research_notes/ to the repo root: keep it that way.
- WF-9 (the super admin in the public demo list) stays as it is.
- centreId only from the session; audit every create, update, role change and deactivation (R2-5); client IP via clientIp().
- No invented figures: where a slice names a file or function that does not exist, it is a proposal; choose the place by the
  function lens and note it in the slice.

End of each working block, report: slices merged (PR numbers), what you verified and how, anything you found that the slice
got wrong, decisions waiting on me, and whether a deploy or re-seed is pending.
```

## Before you start the session

1. Get the task files onto the server (they are uncommitted in the Windows checkout). On Windows, in the lms folder:
   `git checkout -b review2-tasks && git add tasks/README.md tasks/review2 && git commit -m "tasks: review 2 (R2-1 to R2-14)" && git push -u origin review2-tasks`,
   merge the PR, then on the server `cd /home/gagneet/lms && git checkout master && git pull`.
2. A throwaway PostgreSQL database for migrations and DB tests (lms_user has no CREATEDB), e.g. as a superuser:
   `createdb -O lms_user lms_review2`. Give the agent its URL in the session; do not put it in `.env`.
3. GitHub access in the server shell (`gh auth status`) so the agent can open and merge PRs.
4. Start it: `cd /home/gagneet/lms && claude`, paste the prompt.
