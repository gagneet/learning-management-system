# AUD-performance-5: supervisor overview counts with groupBy (P-M7)

Status: In review: PR #260

## Goal
The centre overview counts in the database instead of pulling rows to count them. Same numbers on screen.

## Finding (verified against master d189f93)
- `lib/supervisor/overview.ts`: **Active students** ran `studentSessionEnrollment.findMany({ distinct: ["studentId"] })`
  for this period and the last; Prisma does `distinct` in memory, so every enrolment row came back.
- **Attendance** ran `attendanceRecord.findMany({ select: { status } })` for both periods, only to work out a percentage.
- "Year" compares with last year, so it pulled two years of both.

## Scope
- Active students: `user.count({ where: { studentSessionEnrollments: { some: { session } } } })`, the same session filter
  (centre, period, not cancelled). Each student once, as `distinct` did.
- Attendance: `attendanceRecord.groupBy({ by: ["status"], _count: true })`, and a new `attendanceRateFromCounts` in
  `lib/supervisor-analytics.ts`. `attendanceRate` now calls it, so there is one rule (present + late over marked).
- Not changed: the at-risk list still reads the last 56 days of attendance rows (it needs them per student and week);
  finance never loads them. Money is untouched (Decimal, converted once, as before).

## Tests (`tests/api/supervisor-overview-counts.test.ts`, mocked Prisma)
- Neg: no `studentSessionEnrollment.findMany`; for finance (no at-risk list) no `attendanceRecord.findMany` at all.
- Pos: week, term and year show the counted students, the delta, and the attendance % and points delta from the
  grouped counts; `attendanceRateFromCounts` equals `attendanceRate` on the same records.
- Scope: both queries filter on the user's centre; the groupBy is by status.
- Edge: an empty period shows "0" and "—", with no delta and no divide-by-zero.
