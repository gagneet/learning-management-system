# PAY-2 Rate cards: model, resolver, API, admin screen

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

FeatureTrace: `staff-pay`. Design §3.4.

## Goal
Effective-dated pay rates per position (centre default) or per staff member (override), by activity and mode, with basis HOURLY / PER_SESSION / PER_STUDENT / ANNUAL_SALARY, casual loading % and minimum paid minutes.

## Scope
- Prisma: `PayRate`, enums `PayActivity`, `PayBasis`. `amount Decimal(10,2)`, `casualLoadingPct Decimal(5,2)`.
- `lib/pay/rates.ts`: `resolveRate(rates, {staffId, positions, activity, mode, date})` (pure) → `{rate} | {error: "NO_RATE" | "AMBIGUOUS", candidates}`. Precedence: staff-specific > position default; exact mode > null mode; effective range inclusive.
- `app/api/finance/pay-rates/` GET (`PAY_RATE_VIEW_ALL`), POST (`PAY_RATE_MANAGE`). "Change rate" = POST with effectiveFrom, which closes the previous matching row (`effectiveTo = from − 1 day`) in one transaction. No PUT on amount and no DELETE; a rate never used by a pay line may be voided.
- Screen `/dashboard/supervisor/staff/rates`: centre defaults table + per-staff overrides; history per row.
- Audit every insert/close (old and new amount).

## Decisions applied (design §7)
- Default one rate per activity (mode null); an ONLINE override is optional (decision 13). Show the award minimum beside the rate as a warning, never a block (decision 1).
- `Center.settings.payroll.penalties` holds the time-band multipliers (weekday outside 7am–7pm and Saturday 145%, Sunday 175%, public holiday 250% for casuals); used by PAY-3.

## Out of scope
Award minimum checks (the system stores the owner's rates; the screen links to the FWO pay guides).

## Acceptance criteria
- TEACHER cannot read any rate through this API (403), including their own; own pay is visible via PAY-5.
- Rates are Decimal end to end; the client receives strings or numbers only.

## Tests (Jest `tests/api/pay-rates.test.ts`)
**Negative**: TEACHER/SUPERVISOR GET → 403; negative amount → 400; loading > 100 → 400; effectiveFrom inside an existing row's range for the same key without closing → handled by close-and-insert, never overlap; ANNUAL_SALARY with mode set → 400.
**Positive**: resolver picks staff override over default; exact mode over null; new rate closes the old one; history ordered.
**Edge**: date equal to effectiveTo (inclusive); two equally specific rows → AMBIGUOUS; no row → NO_RATE; rate starting tomorrow not used today; decimal 33.05 × 1.25 stays exact.

## Files likely touched
`prisma/schema.prisma`, migration, `lib/pay/rates.ts`, `lib/rbac.ts`, `app/api/finance/pay-rates/**`, `app/dashboard/supervisor/staff/rates/**`, tests.

## Dependencies
PAY-1.
