# WF-1: Every date and time is centre time, day-first (partly done in 2.0.0-beta.6)

**Goal**: the same session shows the same time on every screen and for every viewer. Seen on 2026-12-08 for one 4:25 pm session:
"4:25 pm" (lists), "5:25 am" (register header: server zone, UTC), "10:55 am" (student session page and the console's work record:
the browser's zone, here India). Audit log and approvals showed `12/8/2026, 5:33:10 AM` (UTC, US month-first). Parent payments
showed "Due 11/17/2026" for the invoice the parent overview calls "due Wed 18 Nov".

**Cause**: `toLocaleString()` / `toLocaleDateString()` / `toLocaleTimeString()` without a `timeZone` use the server's zone in server
components and the device's zone in client components; without a locale they use en-US.

**Done in this slice**
- `formatInZone(value, timeZone, format)` in `lib/academic/timezone.ts` (pure, client-safe; formats: time, date, numericDate, dateTime,
  dayDateTime, stamp; en-AU; invalid zone → default; missing date → "—")
- Register header (`app/dashboard/tutor/attendance/[sessionId]/page.tsx`)
- Student session page start time (`StudentWorkspace`, zone carried in `StudentWorkspaceView.session.timeZone`)
- Tutor console work record (`TutorConsole`, `ConsoleSession.timeZone`)
- Audit log, approvals (`stamp` in the signed-in user's centre zone)
- Ticket list and detail
- `shortDate()` in `components/finance/format.ts` (parent payments, fees, invoices, transactions): day-first, centre day
- Super admin "Recent enrollments" and parent Permissions "Allowed since": en-AU

**Still to do** (each is an unzoned call found by `grep -rnE "toLocale(Date|Time)?String\(" app components lib | grep -v timeZone`)
- `components/exercises/AttemptReview.tsx`, `components/tutoring/PaperMarkForm.tsx`, `components/catchups/CatchUpDetail.tsx`,
  `components/help/HelpRequestDetailPage.tsx`, `app/dashboard/assessor/moderation/page.tsx`, `lib/marking/tutor-load.ts`,
  `app/dashboard/tutor/marking/page.tsx`, `app/dashboard/tutor/students/**` (five files), `app/admin/users`, `app/admin/login-logs`,
  `app/admin/classes/[id]/schedule`, `app/admin/assessments/[levelId]`, `app/api/v1/assessment-export`
- Thread the centre's zone into `shortDate()` callers (it defaults to `DEFAULT_TIMEZONE` today) and into ConsentSettings
- Audit log From/To filters parse the day as UTC midnight (`day()` in the audit page): use `dayRangeInZone`
- Super admin sees every centre: decide whether rows show the row's centre zone or the viewer's (today: the viewer's)
- ESLint rule (`no-restricted-syntax`) banning the three methods without a `timeZone` option outside `lib/academic/timezone.ts`

**Acceptance**
- No screen shows a time that differs from the centre's wall clock, whatever `TZ` the server runs with and whatever the device zone is
- Dates are day-first everywhere; no `M/D/YYYY`
- A due date stored as centre midnight shows as that day

**Tests** (`tests/api/format-in-zone.test.ts`, written first; `tests/api/tutoring-workspace.test.ts`)
- Negative: unknown zone falls back to the default; null/invalid date gives "—"
- Positive: 05:25 UTC reads 4:25 pm in Sydney, 10:55 am in Kolkata; ISO strings accepted; stamp has seconds
- Edge: 13:00 UTC on 17 Nov is 18 Nov in Sydney; the workspace view carries the centre zone and falls back when it is invalid
- To add with the remaining work: a Playwright check that runs with `TZ=UTC` and a browser `timezoneId` of `Asia/Kolkata` and
  compares the register header, the student session page and My Sessions for one seeded session
