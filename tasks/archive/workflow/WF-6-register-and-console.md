# WF-6: The register and the live console agree (done: beta.6 + unreleased)

**Goal**: in the walkthrough the two never met.
- Mia handed in an exercise in the session and was "Location unknown" throughout; Jane and Mia, marked Present, stayed "Location unknown"
- Leo was marked Absent at 4:28 pm (catch-up created at once), then signed in, finished a plan item, and showed as
  "On track". Nobody was told; he now has session work and a catch-up for the same session
- The console has no way to mark who is here; the register is a separate page with no link from the console
- Jane never signed in and read "On track · Waiting for you"; Leo, also not signed in, read "Idle · Hasn't started"

**Done in beta.6**
- Console tiles carry the register's word ("Register: Absent"); the header has a Register link while the session runs
- `arrivedAfterAbsent()` in `lib/tutoring/console.ts`: marked Absent, then active (heartbeat, or a plan item started or finished) → a warning banner
  "Leo was marked absent but is working: Change the register", and "has arrived" on the tile
- `withdrawCatchUpForAttendance()` in `lib/catchups.ts`: saving Present or Late over an Absent removes the catch-up made for it, only while it is
  untouched (PENDING); the register says "Catch-up withdrawn for Leo", and the removal is audited (DELETE CatchUpPackage)
- Tests: `tests/api/catchups-withdraw.test.ts`, `tests/api/attendance-bulk-catchups.test.ts`, `tests/api/tutoring-console.test.ts`

**Done after beta.8 (unreleased, branch `wf-6-presence`)**
- One-tap presence in the focus panel: In room / Online / Not here (an in-room session offers In room and Not here, an online one
  Online and Not here). It writes the register through `POST /api/academic/sessions/[sessionId]/attendance` (Present or Absent,
  with the new `location`), so catch-up rules and audit are the register's own. The register page stays for corrections
- `AttendanceRecord.location` (`IN_ROOM` / `ONLINE`, nullable, migration `20261209130000_attendance_location`): a hybrid tile's
  location comes from the register first, then an open video join (`studentLocation`)
- `suggestPresent()`: active in the session (heartbeat, plan item) with no register mark → the tile says "Here, not on the register"
  and the focus panel highlights the suggested place
- The arrival banner ("was marked absent but is working") gets **Mark late**: Late + the untouched catch-up withdrawn + audit entries
- An absence marked while the session is LIVE gets its catch-up when the session ends (`ensureCatchUpsForSessions()` in
  `lib/catchups.ts`, called by the session PUT on End for all, audited, and by the expiry job). The nightly backfill skips LIVE sessions.
  A parent-reported absence (`/api/v1/absences`) keeps its catch-up at once
- "Not here yet" (new need state `away`): in a LIVE session, a student with no activity, no Present/Late mark and no video join
- The student's session page tells a student marked Absent, linking the catch-up once it exists

**Decisions taken (defaults)**
- One tap marks **Present**, not Late; Late comes from the arrival banner or the register page
- "Not here yet" applies to every student who has not arrived, not only those whose first item is tutor-led (WF-8 Acceptance)
- The control lives in the focus panel (one tap after opening the student): a tile is a single button and cannot hold three more

**Scope**: `lib/tutoring/console.ts` (studentState, studentLocation), `components/tutoring/TutorConsole.tsx`, `lib/attendance-marking.ts`,
`lib/catchups.ts` (`ensureCatchUpForAbsence`), `app/dashboard/tutor/attendance/[sessionId]`.

**Acceptance**
- Each console tile has a one-tap presence control (In room / Online / Not here) that writes the register; the register page stays for corrections
- A student active in the session (heartbeat, exercise, plan item) with no register row is suggested as Present; hybrid location comes from the control, or the video join
- A student marked Absent who then becomes active raises "Leo has arrived: change to Late?" in Needs you now; accepting sets Late and cancels the untouched catch-up
- A catch-up for an absence in a LIVE session is created when the session ends, not at the moment of marking (a parent-reported absence keeps its current behaviour)
- A student with a tutor-led first item who has not arrived is "Not here yet", not "On track"
- A student marked Absent is told on their session page, with the catch-up linked

**Tests**
- Negative: activity from a student of another session does nothing; a completed catch-up is never cancelled; EXCUSED is not overridden by activity
- Positive: tap Online → register row + tile location; arrival prompt → Late + catch-up cancelled + audit entries
- Edge: marked Absent, arrives after the session ended (stays Absent); two tutors marking at once; parent-reported absence, then the student attends
