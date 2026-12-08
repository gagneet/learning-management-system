# WF-3a: End session for one student, and for all (done, 2.0.0-beta.7)

Parent: `WF-3-end-of-session.md`. Design: `docs/research/session-close-and-resume.md` §1.

**Goal**: a tutor can end the session for one student while the others keep working (left early, finished everything,
or the tutor wants to mark their work), and "End session for all" ends it for everyone still working. Either way the
enrolment records when and by whom it ended, which WF-3b (wrap-up) and WF-3c (reopen) build on.

## Scope

- Migration: `StudentSessionEnrollment.endedAt`, `endedById` (→ User, SetNull). Not `wrapUpAt`: that comes with WF-3b.
- `POST /api/academic/sessions/[sessionId]/students/[studentId]/end`: the session's tutor or a centre leader
  (supervisor, centre admin, super admin) of that centre; session must be LIVE; sets `endedAt`/`endedById` once (conditional
  on `endedAt` null), closes the student's open help request, audited.
- Ending the whole session (tutor's "End session for all", `PUT /api/academic/sessions/[id]` → COMPLETED) and the expiry
  job (`closeExpiredSessions`) set `endedAt` on every enrolment still open. An enrolment ended earlier keeps its time.
- One rule for "can this student still work": `studentCanWork()` = session LIVE and enrolment not ended. Used by the
  student's plan-item changes, help requests and paper photos (409 "Your tutor has finished this session for you").
- Console: the focus panel has "End session for [first name]" (asks once); an ended student's tile reads "Ended for this
  student" and moves to a "Finished" group; the header button reads "End session for all".
- Student's session page: "Your tutor has finished this session for you. Here is what you did."; no Start / finished /
  help / join buttons; the page stops re-reading the server.

**Not in this slice**: wrap-up (WF-3b), reopen and the reopen window (WF-3c), carry-over (WF-3d).

## Acceptance

- Ending one student leaves the session LIVE and the other students' screens unchanged
- The ended student can't start or finish items, ask for help or add photos (server refuses, screen hides the buttons)
- "End session for all" and the expiry job stamp `endedAt` on every enrolment still open; earlier ends are kept
- Every end is audited with who did it

## Tests (written first)

- **Negative**: a student can't end anyone (403), not even themselves; another tutor can't (403); a supervisor of
  another centre can't (403); not LIVE → 409; a student not in the session → 404; already ended → 409; an ended student's
  plan-item change, help request and photo → 409
- **Positive**: the tutor ends one student: `endedAt`, `endedById` set, open help closed, audit written; a supervisor of
  the centre can do it too; the student's workspace shows `endedAt`; `studentState` reads "Ended for this student"
- **Edge**: two ends at the same moment (the conditional update means the second gets 409); "End for all" with one
  student already ended keeps that student's time (`where: { endedAt: null }`); the expiry job ends enrolments of the
  sessions it closes only
