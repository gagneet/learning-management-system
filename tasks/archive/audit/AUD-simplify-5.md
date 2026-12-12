# AUD-simplify-5: one owner for dates and ages

Status: In review: PR #265

Finding: M3 ([reports/simplify.md](reports/simplify.md)). Checked against master after AUD-simplify-4 (PR #255).

## Goal
One rule gives a child's age everywhere, so two screens can't show the same child different ages. One helper writes
"today" as `YYYY-MM-DD` in the centre's zone. Local date formatters that copy a `formatInZone` preset are gone.

## The rule
- `ageInYears(dob, now, timeZone)` in `lib/profile-rules.ts`: whole years by the exact birthday. A date of birth is a
  calendar date at UTC midnight, so its UTC parts are the day; "today" is the day of `now` in the centre's zone
  (`centreTimezone()`). A 29 Feb birthday is reached on 1 Mar in a common year. Missing, invalid or future → null.
- `decimalAge(dob, now, timeZone)`: whole years plus the part of the year since the last birthday. Its whole part is
  always `ageInYears` (the old 365.25-day maths could say 10.0 the day before a 10th birthday).
- `ageOneDecimal`: `decimalAge` rounded down to one decimal place, for display.
- `timeZone` is required everywhere (no default), so every caller passes the centre's zone.

## Findings as found
- Whole years: `lib/profile-rules.ts ageInYears` (UTC today) and `lib/student-band.ts ageOn`/`studentBand` (UTC today).
  Confirmed. `lib/design/age-tiers.ts` was already gone (AUD-simplify-4).
- Decimal 365.25-day years: `lib/student-home.ts` (private `ageInYears`), `lib/supervisor-analytics.ts chronoAge`,
  `lib/tutor-students.ts chronoAge` + `YEAR_MS`, `lib/tutoring/my-day.ts YEAR_MS`; inline in
  `v1/assessment-export` (floored), the tutor assessment grid, the student assessment page and the promote page
  (rounded). Confirmed. `v1/assessment-grid` no longer exists (AUD-simplify-2).
- Whole ages shown as `Math.floor(chronoAge)`: parent overview child switcher, class assessment, tutor student page.
- Day keys: `student-home dayKey` (10 importers), `parent-overview dayKey`, `session-views localDay`,
  `school-terms dateKeyInZone`, the class schedule page, `supervisor/help isoDay`, `HelpRequestList isoDay`. Confirmed.
- Formatters equal to presets: `student-pages shortDay`/`weekdayDate`, `parent-session shortDay`/`dayMonth`,
  `student-home shortDate`, `student-home-data` goal target date. Confirmed.

## Scope
- `lib/academic/timezone.ts`: `dayKeyInZone` (moved from `school-terms dateKeyInZone`); every copy above uses it.
- `lib/profile-rules.ts`: `ageInYears`, `decimalAge`, `ageOneDecimal`. `studentBand`/`studentTier` call `ageInYears`.
- Every age caller passes the centre's zone; the gap helpers (`averageGap`, `levelCards`, `studentGap`,
  `classSubjectGap`, `levelGapRows`, `vsYear`, `subjectLevels`, `loadRisk`) take it as a parameter.
- `familyRequest` (`lib/people-db.ts`) returns the centre's `timeZone` with `todayKey`.
- No migration, no re-seed, no route shape change.

## Tests (`tests/api/age.test.ts`)
- neg: no, invalid or future date of birth → null (both helpers); an invalid date in `formatInZone` → "—".
- pos: birthday today counts, the day before doesn't; born today is 0; six months on is about x.5.
- edge: 29 Feb → reached on 1 Mar in 2027, on 29 Feb in 2028; 12:30 am on the birthday in Sydney (13:30 UTC the day
  before) is the new age in Sydney and the old one in UTC; Sydney DST start (4 Oct 2026) at midnight; unknown zone →
  Sydney; `decimalAge` the day before a birthday stays below the whole year.
- pos: the swapped presets (`dayMonth`, `dayDate`, `date`) give byte-identical output to the old formatters.
- Existing tests now pass the zone (`student-band`, `app-shell`, `p7-admin-pages`, `student-home`, `tutor-students`,
  `assessment-analytics`, `consistency`, `tutor-my-day`, `student-young-band`, `school-terms`).
