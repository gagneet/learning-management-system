# SCH-6 Generate sessions from templates: preview, then commit

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

FeatureTrace: `session-generation`.

## Goal
An admin (or a tutor for their own templates) picks a date range, e.g. a school term, sees exactly which sessions will be created, blocked or warned, then commits.

## Scope
- `POST /api/academic/session-templates/generate` `{templateIds, from, to, dryRun}`. `dryRun: true` returns the classified occurrences with no writes; `false` commits via `commitOccurrences` and returns created/skipped counts.
- Max range 26 weeks. Sessions get the template's mode, capacity, location and title; `provider` OTHER for PHYSICAL.
- One audit entry per commit (template ids, range, counts).
- UI: "Generate sessions" on the templates page (admin: centre view with a tutor filter): range picker, preview table grouped by status, then a Commit button.

## Out of scope
Auto-enrolling students into generated sessions. Recurring re-generation jobs.

## Acceptance criteria
- Commit creates exactly the preview's ok + warn rows, unless state changed in between (re-checked under lock; the response lists any newly blocked rows).
- Running the same commit twice creates nothing the second time.

## Tests
**Jest `tests/api/session-templates-generate.test.ts`**
- Negative: teacher generating another tutor's template → 404; range > 26 weeks → 400; from > to → 400; inactive template → skipped with a reason.
- Positive: dryRun writes nothing; commit creates N sessions + 1 audit; warn rows are created and flagged.
- Edge: a concurrent session created between preview and commit → blocked at commit; closure inside the range; template effectiveTo inside the range.
**Playwright `tests/session-generation.spec.ts`**: preview then commit; sessions appear in the tutor's My Day for that date.

## Files likely touched
`app/api/academic/session-templates/generate/route.ts`, templates page client, `lib/scheduling/generate.ts` (no new logic expected), tests.

## Dependencies
SCH-5.
