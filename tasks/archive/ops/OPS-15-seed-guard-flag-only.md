# OPS-15 Seed guard: only the demo mark counts

**Status (2026-12-10):** Done (2.7.0, PR #193). Follow-up to [OPS-14](../../ops/OPS-14-demo-and-real-data.md). Labels security, database; milestone 5.

## Why
OPS-14 part 1 let a centre with no `demo` key count as demo when its slug was one the seed upserts (`main-campus`,
`online-campus`), because production's centres predated the mark. The 2.6.0 re-seed marked both, so the fallback
now only weakens the guard: a real centre given one of those slugs would be erased.

## Scope
- `prisma/seed-guard.ts`: remove `DEMO_CENTRE_SLUGS`; `isDemoCentre` = `settings.demo === true`, nothing else.
- CLAUDE.md Seeding note, OPS-14 follow-up note, CHANGELOG.

## Tests (`tests/api/seed-guard.test.ts`)
- Negative: a centre with no `demo` key and slug `main-campus` (or `online-campus`, settings null) is real; the seed refuses.
- Positive: an empty database and a demo-only one still seed; `SEED_ALLOW_REAL_DATA=1` still overrides.
- Edge: `demo: false`, `demo: "true"` and array settings are not demo.
