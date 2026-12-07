# PAY-3 Pay lines derived from completed sessions

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

FeatureTrace: `staff-pay`. Design §3.4–3.5.

## Goal
Each completed (or late-cancelled) session produces exactly one DRAFT `PayLine` for its tutor, calculated from the resolved rate and snapshotted. No hand entry.

## Scope
- Prisma: `PayLine`, enums `PayLineStatus`, `PayLineSource`; unique `(source, sourceId, staffId, activity)`; Restrict deletes.
- `lib/pay/calc.ts` (pure): `calcSessionPay({session, presentCount, rate, superRatePct, policy})` → `{minutes, paidMinutes, units, base, loading, gross, superAmount}` or `null` (not payable). HOURLY: each time band (centre timezone) → `minutes / 60 × amount × bandMultiplier` (design §3.4 penalties). PER_SESSION: 1 × amount. PER_STUDENT: present+late × amount. Loading = base × pct. Super = gross × superRate (0 if `superApplicable` false). Status mapping per design §3.5, with `lateCancelHours` / `lateCancelPayPct` from `Center.settings.payroll`.
- `lib/pay/super.ts`: `superRateFor(date, centreSettings)` with code table `SG_RATES` (11% from 2023-07-01, 11.5% from 2024-07-01, 12% from 2025-07-01), centre override, and `RangeError` before the first entry.
- `lib/pay/attendance.ts` (pure): `minEngagementTopUps(lines, {minEngagementMinutes, attendanceGapMinutes, tz})` groups a casual's same-day lines (gap ≤ 60 min) into attendances and returns one `MIN_ENGAGEMENT` line per attendance under the minimum.
- `lib/pay/materialise.ts`: `materialiseSessionPay(centreId, range)` upserts DRAFT lines only; never touches APPROVED/EXPORTED/VOID; records NO_RATE/AMBIGUOUS as issues in the result rather than throwing.
- Trigger: on session status → COMPLETED/CANCELLED (in the existing session update route) plus a nightly `npm run job:materialisePay` for the trailing 14 days (catches missed hooks).

## Out of scope
Approval/export (PAY-5); assessments, claims, salary (PAY-4).

## Acceptance criteria
- Idempotent: running twice yields the same lines.
- Changing a rate after approval never changes approved lines; DRAFT lines are recalculated on the next run (the Teachworks "recalculate" pattern, made explicit).
- Sessions with no tutor profile/rate appear in the issues list, not silently skipped.

## Tests (Jest `tests/api/pay-calc.test.ts` pure, `tests/api/pay-materialise.test.ts` mocked prisma)
**Negative**: SCHEDULED session → null; CANCELLED 48 h ahead → null; no rate → issue NO_RATE; approved line not overwritten.
**Positive**: 60-min casual HOURLY $40 + 25% + 12% super → base 40.00, loading 10.00, gross 50.00, super 6.00; PER_STUDENT with 4 present + 1 late + 1 absent → 5 units; ONLINE rate chosen for an ONLINE session.
**Edge**: one 60-min session (casual, Misc) → 60 min + 60-min MIN_ENGAGEMENT top-up; two back-to-back 60-min sessions → 120 min, no top-up (not 240); sessions 3 h apart → two attendances, two top-ups; Saturday session → 145%; weekday 6:30–7:30pm → 30 min ordinary + 30 min at 145%; public-holiday closure tag → 250%; all students absent → still paid; late cancel with pct 50; `duration` null → endTime − startTime → fallback lessonMinutes; rounding to cents (half-up) on 45-min sessions; contractor → super 0; super-rate boundary 2025-06-30 → 11.5%, 2025-07-01 → 12%; date before 2023-07-01 → RangeError.

## Files likely touched
`prisma/schema.prisma`, migration, `lib/pay/{calc,super,materialise}.ts`, `app/api/academic/sessions/[sessionId]/route.ts` (hook), `scripts/materialisePay.ts`, `package.json` (job script), tests.

## Dependencies
PAY-2.
