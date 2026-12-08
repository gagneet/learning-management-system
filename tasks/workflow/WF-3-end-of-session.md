# WF-3: Ending, resuming and reporting a session (first step 2.0.0-beta.6, WF-3a beta.7, WF-3b beta.8; WF-3c to WF-3f todo)

Research and the proposed model: `docs/research/session-close-and-resume.md`. Seven decisions there need the product owner before WF-3b.

**Seen (2026-12-08)**: "End session" ended the session for everyone on one click, with no undo; the page stayed as a dead console.
A Completed session still offered "Start session". The student's page said "Live now" until reloaded. Nothing asked what each
student finished, nothing decided whether they repeat or move on, and the parent got no report or notification.

**Done in beta.6**
- Console: "End session" asks once ("End for everyone? Keep going / Yes, end session"); once Completed, a banner leads to the register
- Console header has a Register link while the session runs; tiles show the register's word
- Session page: Completed → "Take register" / "Edit register"; no start buttons when Completed or Cancelled; "Register marked 2 of 3"; rate counts Late
- Student session page re-reads the server every 30 s until the session is over
- Tiles outside a live session read "Session not started" / "Session ended, plan not finished", not "Working"

| Slice | Goal | Needs |
|---|---|---|
| WF-3a ✅ | **End session for all** (rename) and **End session for [student]** on the student's panel: sets `endedAt`, the student's screen says it has finished for them, tile moves to "Finished" | done: `WF-3a-end-for-one.md` (`endedAt`, `endedById`; `wrapUpAt` moves to WF-3b) |
| WF-3b ✅ | **Wrap-up** opened by either end: register pre-filled from presence, what each student did, outcome per lesson (suggested, tutor confirms), a note for the family; "wrap-up outstanding" on Today's Sessions and Today in the centre | done: `WF-3b-wrap-up.md` (pass mark fixed at 80% until decision 3; decision 4 moves to WF-3e) |
| WF-3c ✅ | **Reopen** (ended by mistake, or back after a break): session or one student, until the wrap-up is saved, audited | done: `WF-3c-reopen.md` |
| WF-3d ✅ | **Continue next time**: unfinished plan items are held and start the student's next plan, or go out as homework | done: `WF-3d-carry-over.md` (automatic; homework button later) |
| WF-3e ✅ | **Outcome drives the next plan**: Repeat → same lesson, Advance → next, in `generateSessionPlans`; first-try accuracy kept (WF-7) | done: `WF-3e-outcome-drives-plan.md` |
| WF-3f ✅ | **Session report** per student for the parent (and a session summary for the supervisor), optional review before release, notification | done: `WF-3f-session-report.md` (summary and the parent's session list in WF-14) |

**Acceptance (whole feature)**
- A tutor can end one student or everyone; either leads to the same wrap-up; nothing a student did is lost when a session ends
- A session ended by mistake can be reopened by its tutor without a supervisor
- Every student who attended has an outcome per lesson worked on, with who decided it; the next session's plan follows it
- The parent can open a report for each attended session; a centre can require review before release
- "Ended, wrap-up outstanding" is counted where "Register not marked" is today

**Tests** (per slice, written first)
- Negative: a student cannot end or reopen themselves; another tutor cannot wrap up; an outcome cannot change after the report is released; a parent sees only released reports of their own child
- Positive: end one student while others continue; suggested outcome from pass mark and time; carry-over appears first in the next plan; report released → parent notification
- Edge: end for all with one student already ended; reopen after the expiry job closed the session; absent student (Not assessed, no report body beyond the absence); written work marked days later changes "pending marking" to an outcome

**Still open from the first step**
- ~~Plan items on a Completed session are still editable (Done / Skip / minutes): lock them once the wrap-up exists~~ (WF-3d)
- Student Home after the end still shows "Now" / "Continue": show "Today's session has finished" with what was done
- ~~No component test renders the whole `TutorConsole`~~: `tests/api/tutor-console-render.test.ts` (WF-3a; the click-through of the confirm step is still E2E-only)

## Product-owner decisions (2026-12-08)

- **Reopen window**: 5 minutes after the session closes by default, configurable for the organisation; a supervisor can override it for their centre, down to 1 minute.
- **Wrap-up**: optional to close a session. A skipped wrap-up shows as outstanding until an expiry set per organisation (supervisor override per centre).
- **Session reports**: held for supervisor review and edit by default before parents see them.
- **Rejoin**: an ended student comes back only when the tutor or a centre leader reopens them.
- **Settings**: organisation default (super admin, platform settings) with a per-centre override (Centre Settings); the centre's reopen window is 1 minute up to the organisation's value.
- **Reopen defaults** (confirmed): a centre leader may reopen at any time until the wrap-up is saved; a saved wrap-up is never reopened.
- **Carry-over** (decision 6): automatic into the student's next booked session, first in the plan.
- **Repeat** (decision 4): the same lesson with the same exercises.
- **Reports**: in the parent's account and also emailed on release.
- Question 3 (2026-12-08): not fixed. Organisation band, centre value (−20 % of the minimum up to the maximum), tutor per student (±50 % of the centre's): [WF-3g](WF-3g-mastery-rules.md).

