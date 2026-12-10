# OPS-14 Keep demo data apart from the real organisation

**Status (2026-12-10):** Part 1 done (2.6.0, PR #184); part 2 needs the owner (demo address, second database). Decided in
`tasks/DECISIONS-2026-12-10.md` (13). Labels security, database; milestone 5.

## Found
- `prisma/seed.ts` deletes every row of about 50 tables before writing the demo.
- Production lists the demo logins, including the super admin (`DEMO_LOGINS: 'true'` in `ecosystem.config.cjs`).

## Part 1: the seed cannot erase a real organisation (build now)
- A demo centre is marked (for example `Center.settings.demo: true`, written by the seed; no migration).
- The seed stops before deleting anything when any centre without the mark exists, and prints why; an explicit
  `SEED_ALLOW_REAL_DATA=1` overrides (for a throwaway copy only). `seed:check` reports unmarked centres.
- Tests: refuses with one unmarked centre; runs on an empty database and on a demo-only one; the override works.
- Built: `prisma/seed-guard.ts` (`seedGuard`, `isDemoCentre`, `markDemo`), tests `tests/api/seed-guard.test.ts`.
  Production's centres came from the old seed and carry no mark: a centre with no `demo` key whose slug is one the
  seed upserts (`main-campus`, `online-campus`) counts as demo; `demo: false` is always real. The first re-seed after
  this writes the mark. Ceiling: a real centre given one of those two slugs, with no `demo` key, would pass.

## Part 2: two deployments (needs the owner)
- Demo: its own database (`lms_demo`), its own PM2 app and port, its own address, `DEMO_LOGINS` on, re-seeded per release.
- Real: `lms_production` cleared of demo data once, `DEMO_LOGINS` off, never re-seeded, first organisation and centres
  created by the super admin, the super admin password set by the owner.
- Deploy script: migrate both databases, seed only the demo one.

## Follow-up after the 2.6.0 re-seed
- Once every production centre carries `settings.demo: true` (the 2.6.0 re-seed writes it), drop the slug fallback in
  `prisma/seed-guard.ts` (`DEMO_CENTRE_SLUGS`): a real centre someone names "Main Campus" must not count as demo.
- There is no screen to create a centre yet; part 2 needs one (super admin), writing `settings.demo: false`.
