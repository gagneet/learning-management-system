# R2-4: Terms are school terms; expected year follows the school year (todo, P2)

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
