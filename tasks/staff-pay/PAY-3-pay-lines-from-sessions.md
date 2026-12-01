# PAY-3 Pay lines derived from completed sessions

FeatureTrace: `staff-pay`. Design §3.4–3.5.

## Goal
Each completed (or late-cancelled) session produces exactly one DRAFT `PayLine` for its tutor, calculated from the resolved rate and snapshotted. No hand entry.

## Scope
- Prisma: `PayLine`, enums `PayLineStatus`, `PayLineSource`; unique `(source, sourceId, staffId, activity)`; Restrict deletes.
- `lib/pay/calc.ts` (pure): `calcSessionPay({session, presentCount, rate, superRatePct, policy})` → `{minutes, paidMinutes, units, base, loading, gross, superAmount}` or `null` (not payable). HOURLY: `max(minutes, minPaidMinutes) / 60 × amount`. PER_SESSION: 1 × amount. PER_STUDENT: present+late × amount. Loading = base × pct. Super = gross × superRate (0 if `superApplicable` false). Status mapping per design §3.5, with `lateCancelHours` / `lateCancelPayPct` from `Center.settings.payroll`.
- `lib/pay/super.ts`: `superRateFor(date, centreSettings)` with code table `SG_RATES = [{from: "2025-07-01", pct: 12}]` and centre override.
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
**Edge**: minPaidMinutes 120 on a 60-min session → paidMinutes 120; all students absent → still paid; late cancel with pct 50; `duration` null → endTime − startTime → fallback lessonMinutes; rounding to cents (half-up) on 45-min sessions; contractor → super 0; super-rate boundary on 2026-07-01.

## Files likely touched
`prisma/schema.prisma`, migration, `lib/pay/{calc,super,materialise}.ts`, `app/api/academic/sessions/[sessionId]/route.ts` (hook), `scripts/materialisePay.ts`, `package.json` (job script), tests.

## Dependencies
PAY-2.
