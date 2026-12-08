# Next session: WF-3c onwards (written 2026-12-08, after 2.0.0-beta.8)

Paste the prompt below into a new Claude Code session in `/home/gagneet/lms`. It is self-contained; the slice briefs after it are the
detail it points to.

---

## Prompt

```
Continue the workflow review (tasks/workflow/). State: 2.0.0-beta.8 is live (WF-3a end for one student, WF-3b wrap-up and the
ending-sessions settings). Read first: tasks/workflow/NEXT-SESSION.md, tasks/workflow/WF-3-end-of-session.md,
tasks/workflow/WF-3b-wrap-up.md, docs/research/session-close-and-resume.md, and `repolens featuretrace map session-wrap-up
--format tour` and `... session-close-settings --format tour`.

Work in this order, one PR per slice, each in its own worktree under /home/gagneet/lms-worktrees/<slice> (npm ci in each):
1. WF-3c Reopen (all decisions taken; start now).
2. WF-3d Carry-over: ask me decision 6 first (one AskUserQuestion), then build.
3. WF-3e Outcome drives the next plan: ask me decision 4 (and decision 3 if still open) first.
4. WF-3f Session report: ask me "emailed, or in the parent's account only at first?" first.
5. Then WF-14, WF-10, WF-6 (presence), WF-11 (needs its decision), the rest, as in tasks/workflow/README.md.

For each slice: write tasks/workflow/WF-3x-<name>.md first (goal, changes, negative/positive/edge tests), TDD, strict TS, function
lens before editing helpers, featuretrace markers + regenerate maps/owners/lens/docs, CHANGELOG [Unreleased], api.md, the WF-3 table
and README. Verify with tsc, vitest, lint (no warnings in touched files) and next build in the worktree. Open the PR with labels and
the "Tutoring Core" milestone via REST, handle review comments (reply + resolve), then stop and ask me before merging/deploying a
slice that adds a migration. On release: bump package.json/lock + CHANGELOG to the next 2.0.0-beta.N, squash-merge via REST PUT,
tag the merge commit on master, deploy, check https://lms.gagneet.com/api/health, remove the worktree.

Never run migrate, seed, dev or E2E against .env (it is production). Don't run prettier --write.
```

---

## Slice briefs

### WF-3c Reopen (decisions 1 and 7, taken)

- **What**: the tutor ended a student or the whole session by mistake, or the group came back after a break. Reopen one student
  (clear `StudentSessionEnrollment.endedAt` / `endedById`) or the session (COMPLETED → LIVE, clear the stamps that "End session for
  all" / the expiry job set).
- **Who and when**: the session's tutor within `reopenMinutes` of the end (`closeSettingsFor(centreId)` in
  `lib/tutoring/close-settings.ts`; organisation default 5, centre override 1 up to the organisation's value). A centre leader
  (CENTER_ADMIN, CENTER_SUPERVISOR, SUPER_ADMIN) also may; **assume** leaders are not limited by the window until the wrap-up is
  saved, and say so in the PR (it is a default, not a decision). A student never reopens themselves (decision 7).
- **The end time**: `Session` has no ended-at column; the enrolments' `endedAt` (stamped by `endOpenEnrolments` in
  `lib/tutoring/session-end.ts`, by end-for-one and by the expiry job) is the clock. Session reopen = window from the latest
  `endedAt`. A session closed by the expiry job is already past `end + 15 min`: reopening it must move nothing that makes the
  proxy close it again at once (check `isExpired` / `closeExpiredSessions` in `lib/tutoring/session-expiry.ts`).
- **Wrap-up already saved**: refuse to reopen that student once their `wrapUpAt` is set (simplest; say so), or clear it. Pick the
  refusal unless it blocks the "ended by mistake" case in testing.
- **UI**: TutorConsole ended banner and the student's focus panel: "Reopen" with the minutes left; hide after the window.
  Student's page picks it up through its existing 30 s refresh.
- **Audit** every reopen (`auditUpdate`, `clientIp(request)`).
- **Tests**: negative (student / parent / other tutor → 403, other centre → 404, tutor after the window → 409, wrap-up saved → 409);
  positive (one student back while others stay ended; whole session LIVE again; `studentCanWork` true again); edge (reopen after the
  expiry job closed it; centre override of 1 minute; organisation lowered below a centre's stored value).
- No migration expected.

### WF-3d Carry-over (decision 6 open)

- **Ask first**: carried items go into the next booked session automatically, or are offered to the tutor in the planner?
- `SessionPlanItem.carriedFromId` (migration). Source: plan items TODO / IN_PROGRESS on an enrolment whose outcome is CONTINUE
  (`SessionOutcome`, WF-3b). They start the student's next plan, labelled "carried over from Tue 8 Dec" (centre time via
  `formatInZone`). The tutor may instead send them as homework (`HomeworkAssignment` + `HomeworkExercise`).
- An item is carried once; carrying it again links to the original. Cancelled next session → items stay waiting.
- Lock plan items on a Completed session once its wrap-up exists (open item from the WF-3 first step) here or in WF-3c.

### WF-3e Outcome drives the next plan (decision 4 open; decision 3 too if still open)

- **Ask first**: Repeat uses the same exercises again, or a parallel set at the same lesson? And is the 80% pass mark / 1.5× time
  right, and centre-configurable? (If yes, add `passMark` to the ending-sessions settings and drop the `ponytail:` constant
  `PASS_MARK` in `lib/tutoring/wrap-up.ts`.)
- `generateSessionPlans` (`lib/tutoring/session-plan.ts`) reads the latest `SessionOutcome` per student and lesson: REPEAT → same
  lesson, ADVANCE → next (`StudentAgeAssessment.currentLessonNumber` moves on), CONTINUE → carried items first (WF-3d).
- First-try accuracy kept beside the final score (WF-7 "still to do"); the suggestion may use it (Repeat when first-try is under a
  threshold although the final passed).

### WF-3f Session report (decision 5 taken: held for supervisor review; email open)

- **Ask first**: emailed, or in the parent's account only at first?
- `SessionReport` (enrolment unique, body JSON + the tutor's family note, DRAFT / AWAITING_REVIEW / RELEASED, released by / at,
  centre). Built from the wrap-up; a supervisor edits and releases; release notifies the parent (`lib/notifications.ts`).
- Outcome cannot change after release. A parent sees only released reports of their own child. Feeds WF-14 (parent session page)
  and a supervisor session summary.

### Beyond WF-3

- **WF-14** parent session page, withdraw an absence, "Ask about this session" (after WF-3f).
- **WF-10** booking conflicts (`findConflicts()`; tutor/room block, student warns).
- **WF-6** one-tap presence on the console tile; catch-up created when the session ends.
- **WF-11** marking ownership: needs the "who marks what" decision.
- **WF-1** remaining screens, **WF-7** / **WF-12** / **WF-13** leftovers, **WF-8** "Waiting for you" decision.
- Playwright has not been run for WF-3a/3b (the only database is production): needs a separate test database first.
