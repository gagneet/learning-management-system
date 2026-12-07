# SCH-3 Availability UI: my week and centre coverage

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

FeatureTrace: `staff-availability`.

## Goal
Tutors set their weekly availability on a simple grid. Admins see centre coverage by day/hour and mode, and enter closures.

## Scope
- `/dashboard/tutor/availability`: week grid (Mon–Sun × 15-minute rows, centre hours), add/edit/delete slots with a mode selector (In centre / Online / Either), date-range validity, a "time off" list (UNAVAILABLE exceptions).
- `/dashboard/supervisor/availability`: coverage grid with a count of available staff per hour, split into In centre / Online; click a cell to list names; closures list; edit any tutor's week.
- Action cards in `components/dashboard/config/dashboardActions.ts` (only once the pages exist).
- Native inputs (`<input type="time">`, `<select>`), keyboard-accessible; mode shown as text, not colour only.

## Out of scope
Drag-to-paint, calendar sync (Google/Outlook).

## Acceptance criteria
- Times are shown and entered in the centre timezone, labelled with the zone name.
- Breadcrumb/back action follows the PR #60 navigation pattern.
- No placeholder buttons.

## Tests
**Playwright `tests/staff-availability.spec.ts`** (local DB only)
- Negative: a student visiting either URL is redirected; the tutor page does not show other tutors.
- Positive: teacher adds Mon 16:00–18:00 In centre → appears in the grid; supervisor sees the count of 1 at Mon 16:00 In centre; supervisor adds a closure → teacher's Monday disappears that date.
- Edge: an overlapping slot shows the server's 409 message inline; axe check has no serious violations.
**Jest**: pure grid-layout helper (minutes → row index), if one is extracted.

## Files likely touched
`app/dashboard/tutor/availability/{page,AvailabilityClient}.tsx`, `app/dashboard/supervisor/availability/…`, `components/dashboard/config/dashboardActions.ts`, `lib/navigation.ts`.

## Dependencies
SCH-2.
