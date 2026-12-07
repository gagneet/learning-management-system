# SCH-4 Shared session generator with conflict checks

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

FeatureTrace: `session-generation`. Run `repolens lens --lookup generateSessionsFromRule` first.

## Goal
Extract the one existing generator (`generateSessionsFromRule`, `app/api/academic/classes/[id]/schedule/route.ts`) into `lib/scheduling/generate.ts` and fix it. Then every recurring source (class rules now, templates in SCH-6) shares it.

## Scope
- `planOccurrences(spec, range, tz)`: pure. Spec = {tutorId, centreId, weekdays, startTime, minutes, mode, classId?, title, maxStudents?}.
- `classifyOccurrences(occurrences, {existingSessions, availability, closures})` → each occurrence `ok | warn(OUTSIDE_AVAILABILITY | MODE_MISMATCH) | blocked(TUTOR_DOUBLE_BOOKED | CENTRE_CLOSED | ALREADY_EXISTS)`. Pure.
- `commitOccurrences(tx, ...)`: advisory lock per tutor (`pg_advisory_xact_lock`, same pattern as `reserveSessionSeats`), re-check, `createMany` of ok/warn only. Typed input, no `as any`.
- Class schedule route uses it. Fix: mode comes from the rule or class rather than hard-coded `PHYSICAL` (add `sessionMode` to `ClassScheduleRule` with default PHYSICAL to keep current behaviour).

## Out of scope
Templates (SCH-5/6). Room booking. School-term import.

## Acceptance criteria
- Existing class-schedule behaviour is unchanged for a rule with no conflicts.
- A tutor is never double-booked by generation, including under concurrent commits.
- Sessions are not created on centre closures.

## Tests (Jest, `tests/api/scheduling-generate.test.ts`)
**Negative**: overlapping existing session → blocked; closure date → blocked; occurrence identical to an existing one → ALREADY_EXISTS (idempotent); a CANCELLED existing session does not block.
**Positive**: Mon/Wed 16:30 × 60 min over 2 weeks → 4 occurrences at the correct UTC times; within availability → ok; mode taken from spec.
**Edge**: DST weekend; an occurrence touching (not overlapping) an existing session is ok; availability HYBRID accepts both modes; ONLINE-only availability + PHYSICAL session → MODE_MISMATCH warn; range end inclusive; empty weekdays → [].
Route test: class schedule POST still creates sessions and audits (extend `tests/api/classes.test.ts`).

## Files likely touched
`lib/scheduling/generate.ts`, `app/api/academic/classes/[id]/schedule/route.ts`, `prisma/schema.prisma` (ClassScheduleRule.sessionMode), migration, tests.

## Dependencies
SCH-1 (availability expansion and closures).
