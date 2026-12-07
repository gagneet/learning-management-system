# SCH-5 Session templates API and working templates page

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

FeatureTrace: `session-generation`.

## Goal
Make `SessionTemplate` (already in the schema, unused by any API) the recurring "planned slot": tutor, day, time, mode, capacity. Replace the dead "Create Template" button on `/dashboard/tutor/resources/templates`.

## Scope
- Schema: `SessionTemplate.maxCapacity` → `Int?` (null = centre default; migrate the 15 default to null where it equals the old default), plus `effectiveFrom`, `effectiveTo?`, `physicalLocation?`.
- `app/api/academic/session-templates/` GET/POST/PUT/DELETE (deactivate = `isActive false`). TEACHER: own templates only. CENTER_ADMIN/SUPERVISOR: any tutor in centre. Capacity via `parseGroupSizeInput` (warn above 6, cap 25). The response includes availability warnings from `classifyOccurrences` for the next 4 weeks.
- Templates page: list + create/edit form; shows warnings.
- Audit every write.

## Out of scope
Generating sessions (SCH-6).

## Acceptance criteria
- Capacity above the centre max → 400; above 6 → saved with a `GROUP_ABOVE_EFFECTIVE_SIZE` warning.
- A template outside the tutor's availability saves with a warning (not an error).
- No placeholder button remains.

## Tests
**Jest `tests/api/session-templates-routes.test.ts`**
- Negative: 401/403; teacher creating for another tutor → 404; capacity 26 → 400; end ≤ start → 400; cross-centre tutor → 404.
- Positive: create/list/update/deactivate with audits; warning when outside availability.
- Edge: null capacity uses centre default; deactivating twice is a no-op; existing 3 production rows (capacity 15) migrate cleanly.
**Playwright `tests/session-templates.spec.ts`**: teacher creates a template and sees it in the list; the button works.

## Files likely touched
`prisma/schema.prisma`, migration, `app/api/academic/session-templates/**`, `app/dashboard/tutor/resources/templates/page.tsx` (+ client form), tests.

## Dependencies
SCH-4.
