# WF-1: Every date and time is centre time, day-first (done: helper in 2.0.0-beta.6, the rest after 2.0.0-beta.8)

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

**Done in the second slice** (the former "Still to do"; `npm run lint` now enforces it)
- Every unzoned call moved to `formatInZone()`: `AttemptReview`, `PaperMarkForm`, `CatchUpDetail`, `HelpRequestDetailPage`,
  assessor moderation, `lib/marking/tutor-load.ts` (returns `timeZone` for the queue), tutor marking page and homework page,
  `app/dashboard/tutor/students/**` (list, profile, assessment view, report), student level lesson, admin Users, Login Logs,
  class schedule, promotion tests on `app/admin/assessments/[levelId]`, super admin recent enrolments, `api/v1/assessment-export`
- Server pages get the zone from `centreTimezone()` and pass it to client components as a `timeZone` prop
- ConsentSettings takes `timeZone` (the parent's centre); `shortDate()` callers already passed it; the level lesson's local
  `shortDate` now uses the placement's centre
- Audit log From/To: `dayRange(from, to, tz)` in `lib/list-specs.ts` (shared with transactions), the centre's midnight to the
  midnight after To (built on `zonedTimeToUtc`, the same arithmetic as `dayRangeInZone`)
- Decision: a super admin who sees every centre gets each row in the row's own centre zone (Users, Login Logs, recent
  enrolments, CSV export); detail pages use the record's centre (catch-up, help request, student assessment, report)
- Birth dates in the CSV export are calendar dates stored at UTC midnight: formatted in UTC so no zone moves them a day
- ESLint `no-restricted-syntax` in `eslint.config.mjs` (outside `lib/academic/timezone.ts`): `toLocaleDateString` /
  `toLocaleTimeString` without `timeZone`; `toLocaleString` with fewer than two arguments (a locale alone may be a Date:
  review on PR #109), with date options, or on `new Date(...)` without `timeZone`. Numbers with options
  (`{ style: "currency" }`) stay allowed; plain numbers use `new Intl.NumberFormat("en-AU").format(n)`
- New format `dayDate` ("Tue 8 Dec")

**Acceptance**
- No screen shows a time that differs from the centre's wall clock, whatever `TZ` the server runs with and whatever the device zone is
- Dates are day-first everywhere; no `M/D/YYYY`
- A due date stored as centre midnight shows as that day

**Tests** (`tests/api/format-in-zone.test.ts`, written first; `tests/api/tutoring-workspace.test.ts`)
- Negative: unknown zone falls back to the default; null/invalid date gives "—"
- Positive: 05:25 UTC reads 4:25 pm in Sydney, 10:55 am in Kolkata; ISO strings accepted; stamp has seconds
- Edge: 13:00 UTC on 17 Nov is 18 Nov in Sydney; the workspace view carries the centre zone and falls back when it is invalid
- `tests/api/format-in-zone.test.ts`: `dayRange` (Sydney midnight, one end only, malformed → none), `dayDate`, and the lint
  rule (flags unzoned dates; allows zoned dates, numbers with a locale, the helper's own file)
- `tests/api/centre-time-render.test.ts`: CatchUpDetail, AttemptReview, PaperMarkForm, ConsentSettings show 18 Nov for
  13:30 UTC 17 Nov in Sydney; edge: a UTC centre stays on the 17th
- `tests/centre-time.spec.ts` (Playwright, browser `timezoneId` Asia/Kolkata; run the server with `TZ=UTC`): the register
  header, the student session page and My Sessions show the same centre start time for one seeded LIVE session. Not run in
  the PR (needs a seeded database)
