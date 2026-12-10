# WF-14c: "Absent or late?" and the notice on the tutor's session page

Follow-up to [WF-14b](WF-14b-late-online.md).

**Goal**
- The parent's button says what it now covers. It read "Report absence" although the dialog also offers Will be late and
  Joining online; parents wanting to say "late" would not open it. Now "Absent or late?" (accessible name
  "Absent or late: <session>"). The dialog title ("Can't make it as planned?") and its Report absence / Tell the tutor submit
  buttons are unchanged.
- The tutor's session page (`/dashboard/tutor/sessions/[id]`) shows the parent's notice ("Late ~15 min", "Joining online") on the
  roster row, as the register, console and Today's Sessions already do.
- The same page's roster puts a student under Online / In the room by the register's place (a parent's "joining online", or the
  tutor's mark), the rule the live console uses; before, it went by an open video join only, so a "joining online" student
  showed under "Location unknown".

**Changes**
- `components/parent/ReportAbsenceButton.tsx`: trigger text and accessible name.
- `lib/tutoring/session-views.ts`: `rosterGroups` passes the student's `marked` place to `studentLocation`.
- `app/dashboard/tutor/sessions/[id]/page.tsx`: roster rows carry `marked` and `notice` (`noticeLabel`), and show the chip.
- `tests/new-screens.spec.ts`: the E2E selector follows the new name.

**Tests**
- Negative: past rows and reported/live sessions have no "Absent or late?" (`parent-sessions`, `parent-dashboard-view`,
  `parent-absence-notice`); an in-centre session stays "In the room" whatever the register says.
- Positive: upcoming rows have exactly one "Absent or late?" with the session in its accessible name; a hybrid roster groups a
  student marked ONLINE under Online and IN_ROOM under In the room, and the notice passes through.
- Edge: no register place and no video join → "Location unknown" (unchanged).
