# SCH-1 Availability model and pure expansion

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

Design: [docs/research/staff-scheduling-and-pay.md §3.2](../../docs/research/staff-scheduling-and-pay.md). FeatureTrace tag: `staff-availability`.

## Goal
Store each staff member's recurring weekly availability (wall-clock in `Center.timezone`, mode ONLINE/PHYSICAL/HYBRID) plus dated exceptions and centre closures. Expand them into concrete UTC intervals with one pure function.

## Scope
- Prisma: `StaffAvailability`, `StaffAvailabilityException`, enum `AvailabilityExceptionKind`. Reuse `DayOfWeek` and `SessionMode`. Migration via `npm run db:migrate:dev` (local DB only; never against `.env`).
- `lib/scheduling/availability.ts`:
  - `parseAvailabilityInput(input)`: validates HH:mm on a 15-minute grid, end > start, no overnight, effectiveTo ≥ effectiveFrom.
  - `findOverlaps(rows)`: same staff, same day, overlapping effective ranges.
  - `expandAvailability(rows, exceptions, {from, to}, tz) → {staffId, start, end, mode}[]`: uses `zonedTimeToUtc`/`zonedParts` from `lib/academic/route-helpers.ts`. UNAVAILABLE subtracts, EXTRA adds, staff-null exception = centre closure subtracts for everyone.

## Out of scope
API, UI, session generation.

## Acceptance criteria
- Expansion is correct across the AEDT start/end weekends (`Australia/Sydney`) and for a non-DST zone (`Australia/Brisbane`).
- A partial-day UNAVAILABLE splits an interval; an all-day one removes it; a centre closure removes every staff member's intervals that day.
- No `any`; types derived from Prisma payloads.

## Tests (Jest, `tests/api/scheduling-availability.test.ts`, written first)
**Negative**
- Rejects `"25:00"`, `"16:07"` (off grid), end ≤ start, end past midnight, effectiveTo before effectiveFrom, unknown mode.
- `findOverlaps` flags 15:00–17:00 + 16:00–18:00 on the same day for the same staff.
**Positive**
- Mon 15:30–18:30 PHYSICAL over 2 weeks gives 2 intervals with the correct UTC instants.
- EXTRA on a Saturday adds an interval with its own mode.
- Adjacent rows (15:00–16:00, 16:00–17:00) are not overlaps.
**Edge**
- DST change weekend: local 16:00 is preserved and the UTC offset shifts.
- effectiveFrom/effectiveTo boundaries are inclusive.
- Exception exactly covering the interval leaves nothing; an exception outside the interval changes nothing.
- An empty range returns `[]`.

## Files likely touched
`prisma/schema.prisma`, `prisma/migrations/*_staff_availability/`, `lib/scheduling/availability.ts`, `tests/api/scheduling-availability.test.ts`.

## Dependencies
None.
