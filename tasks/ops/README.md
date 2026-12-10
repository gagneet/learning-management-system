# Operations: security, jobs, end-to-end tests, email, review 3 (planned 2026-12-10)

Items carried from `tasks/archive/workflow/NEXT-SESSION.md` and from tasks/README.md's open items, never done.

| Slice | What | Priority | Status |
|---|---|---|---|
| [OPS-1](OPS-1-nodemailer.md) | All 20 open Dependabot alerts (4 high) are in `nodemailer` 7.x: upgrade to ≥ 10.1.4 | P1 | Done (2.2.2, PR #148) |
| [OPS-2](OPS-2-cron.md) | Install the scheduled jobs on the server (none are in the crontab) | P1 | Todo (the owner runs it) |
| [OPS-3](OPS-3-e2e-throwaway-db.md) | Playwright E2E on a throwaway database, then keep it green | P1 | Todo |
| OPS-4 | Email: set `EMAIL_SERVER_HOST` (+ `_PORT`, `_USER`, `_PASSWORD`, `EMAIL_FROM`) in `.env.production` and in `ecosystem.config.cjs`, so session reports and invitations are emailed; send one test report | P2 | Waiting on the owner's mail account |
| [OPS-5](OPS-5-review-3.md) | Review 3: what reviews 1 and 2 did not cover | P2 | Todo |
| OPS-6 | Repolens and featuretrace regenerated after the curriculum work (CUR-1 to CUR-15) | P3 | Done (2.2.1) |
