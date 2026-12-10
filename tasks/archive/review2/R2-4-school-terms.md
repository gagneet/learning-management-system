# R2-4: Terms are school terms; expected year follows the school year (done in 2.2.0, PR #137, P2)

**Decision (2026-12-09)**: the school year is recorded at enrolment (`User.schoolYear` or similar, asked by R2-5's add-student form).

**Seen**: "Main Campus · Term 4", "vs Term 3", and the parent's "Term 1 … Term 4" chart. In code a term is a calendar quarter
(`termPoints()` in `lib/parent-overview.ts`: "Terms 1–4 of the current year (calendar quarters)"). The parent chart's
age-expected line moves from Year 4 to Year 5 between Term 1 and Term 2, because `expectedByTerm()` takes the child's age on the
last day of each quarter: the expected year changes on the birthday.

**Why it matters**: NSW public school terms are not quarters. For 2027 the department lists, for students in the eastern
division, Term 1 from 3 February to 9 April and Term 2 from 29 April to 2 July; Term 3 runs 20 July to 24 September and Term 4
11 October to 17 December (https://education.nsw.gov.au/schooling/calendars/2027). Independent and Catholic schools set their
own dates, and other states differ. A centre's "this term" figures (attendance, revenue, lessons) therefore include school
holidays and cut real terms in the wrong place, and "vs Term 3" compares unequal things. A child's school year is fixed for the
calendar year by a cut-off date, not by their birthday, so "age-expected Year 5" should not change in April.

**Scope**: `Center.settings.terms` (four start/end dates per year, pre-filled from the state's published calendar and
editable), `periodRanges()` in `lib/supervisor-analytics.ts`, `termPoints()` / `expectedByTerm()`, the supervisor overview
header, the export; `expectedYear()` takes the cut-off (state default: NSW turns 5 by 31 July to start Foundation that year)
or, better, the student's actual school year when the centre records it (`User.schoolYear`, asked at enrolment).

**Acceptance**
- "Term 4" on any screen is the centre's own Term 4 dates; holiday weeks are shown as holidays, not as low attendance
- A centre admin can see and change the year's term dates in Centre Settings; a new year is pre-filled
- The expected year for a student is the same all year, and is the recorded school year when there is one
- Week and Year views are unchanged

**Tests**
- Negative: a date in the holidays belongs to no term; a centre with no dates set falls back to the state default, not to quarters silently (the header says "default NSW dates")
- Positive: 15 October 2027 is Term 4; a child born 1 June is in the same expected year in March and in August
- Edge: Western division (Term 1 starts a week later), a centre in another state, a term that spans the daylight-saving change, a student repeating or accelerated a year

**Built** (branch `r2-4-school-terms`)
- `lib/academic/school-terms.ts` (pure, client-safe): `NSW_TERMS` (2026 and 2027, eastern division, student days; 2026 from
  https://education.nsw.gov.au/schooling/calendars/2026: T1 2 Feb–2 Apr, T2 22 Apr–3 Jul, T3 21 Jul–25 Sep, T4 13 Oct–17 Dec;
  2027 as above), `termsFor(settings, year)` → `{ terms, isDefault }`, `termOf(dateKey, terms)` (null in the holidays),
  `termStart`/`termEnd` (calendar days in the centre zone via `zonedTimeToUtc`, so a term across a daylight-saving change is
  whole days), `isHolidaySpan`, `parseTermsInput` (4 terms, in order, start ≤ end, no overlap, inside the year) and
  `expectedSchoolYear(dob, foundationYear, calendarYear)`.
- Expected year: the recorded school year (`User.foundationYear`, R2-5a) wins; else from date of birth with the NSW cut-off
  (turns 5 by 31 July → Foundation that year). It depends on the calendar year only, so it never changes mid-year. Replaces
  `expectedYear(age)` in `lib/supervisor-analytics.ts` (removed) and the copy in `lib/tutor-students.ts`
  (`schoolYearLabel(dob, foundationYear, calendarYear)`). Callers: parent dashboard and assessment page, supervisor overview
  (risk rows, progress by year group), Students at risk, assessment analytics, tutor My Students and student profile.
- `periodRanges(period, now, tz, centreSettings)`: "term" = the centre's current term, or in the holidays the most recent
  term (whole, `thisLabel` "last term"), against the previous term (Term 1 against last year's Term 4), same elapsed time
  capped at that term's end. Label "Term 4 2026"; `defaultTerms` flags the built-in dates and the overview header (and so
  the CSV export, which prints the header) adds "(default NSW dates)". Week and year unchanged. The parent page's "this term"
  figures use the same range (end = term end in the holidays).
- `termPoints(now, tz, settings)`: the parent chart's Term 1–4 points are the real terms.
- Centre Settings → **School terms** (`components/SchoolTermsForm.tsx`, centre admins: `CENTRE_SETTINGS_MANAGE`): this year
  and next, pre-filled; `GET/PUT /api/academic/centre-settings/terms` (session centre only, `preventCentreIdInjection`,
  audited) writes `Center.settings.terms[year]`. No migration.
- Holiday weeks: `attendanceWeeks(..., isHoliday)` marks a week wholly in the holidays where the student was only marked
  absent as `"holiday"`; `AttendanceStrip` draws it grey and says "Attended n of m weeks, k school holiday weeks".
- Decisions / not done: a year with no NSW table (2028+) copies the latest table's days onto that year, still flagged
  default (add the year to `NSW_TERMS` when published). No state picker: a centre in another state enters its own dates.
  A super admin's "All centres" overview uses their home centre's terms. No "reset to default" button (a centre re-enters the
  dates). Revenue chart columns stay months/weeks.
- Tests: `tests/api/school-terms.test.ts` (holidays in no term, NSW fallback flagged, 15 Oct 2027 = Term 4, born 1 June same
  year all year, recorded year wins incl. repeating/accelerated, western-division centre dates, daylight-saving term,
  periodRanges in term/holidays, termPoints, holiday weeks, the PUT/GET route); updated parent-overview,
  supervisor-analytics, tutor-students and ui-primitives tests.
