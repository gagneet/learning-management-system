# OPS-14 Keep demo data apart from the real organisation

**Status (2026-12-11):** Part 1 done (2.6.0, PR #184); part 2 at the move to production (owner decision 2026-12-11). Decided in
`tasks/archive/DECISIONS-2026-12-10.md` (13). Labels security, database; milestone 5.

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

## Part 2: going live (owner, 2026-12-11)
No second deployment for now. lms.gagneet.com is the demo, run and deployed exactly as production will be: same code,
same build, same deploy steps (backup, migrate, health check). The only difference is the data. At the move to a proper
domain and production:
- `DEMO_LOGINS` off; demo data cleared once (or a fresh database migrated); never re-seeded after that.
- First organisation and centres created by the super admin (needs a create-centre screen writing `settings.demo: false`);
  the super admin password set by the owner.
- Email (OPS-4) set up with the new domain.
- Legal claims on `/privacy` and `/terms` checked ([OPS-20](OPS-20-privacy-claims-before-production.md)).
Until then no real organisation's data goes in: the demo logins, including the super admin, are public.

## Follow-up after the 2.6.0 re-seed
- Done in [OPS-15](../archive/ops/OPS-15-seed-guard-flag-only.md): the 2.6.0 re-seed marked both production centres, so the slug
  fallback (`DEMO_CENTRE_SLUGS`) is gone; only `settings.demo: true` counts as demo.
- There is no screen to create a centre yet; part 2 needs one (super admin), writing `settings.demo: false`.
