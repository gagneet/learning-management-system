# Operations: security, jobs, end-to-end tests, email, review 3 (planned 2026-12-10)

Items carried from `tasks/archive/workflow/NEXT-SESSION.md` and from tasks/README.md's open items, never done.

| Slice | What | Priority | Status |
|---|---|---|---|
| [OPS-1](../archive/ops/OPS-1-nodemailer.md) | All 20 open Dependabot alerts (4 high) are in `nodemailer` 7.x: upgrade to ≥ 10.1.4 | P1 | Done (2.2.2, PR #148) |
| [OPS-2](OPS-2-cron.md) | Scheduled jobs as systemd timers, `scripts/jobs.sh`, in `ubuntu-serverctl.sh` | P1 | Built; the owner runs `sudo scripts/jobs.sh install` |
| [OPS-3](../archive/ops/OPS-3-e2e-throwaway-db.md) | Playwright E2E against the demo database (owner, 2026-12-11), then keep it green | P1 | Done (2.8.0, PR #216; E2E run: 527 passed) |
| OPS-4 | Email: set `EMAIL_SERVER_HOST` (+ `_PORT`, `_USER`, `_PASSWORD`, `EMAIL_FROM`) in `.env.production` and in `ecosystem.config.cjs`, so session reports and invitations are emailed; send one test report | P2 | At the move to a proper domain and production (owner, 2026-12-11) |
| [OPS-5](OPS-5-review-3.md) | Review 3: what reviews 1 and 2 did not cover | P2 | Todo |
| OPS-6 | Repolens and featuretrace regenerated after the curriculum work (CUR-1 to CUR-15) | P3 | Done (2.2.1) |
| [OPS-7](../archive/ops/OPS-7-nav-gaps.md) | Menu links: Skill Map for tutors, All Courses for centre admins (supervisor money items were already there) | P2 | Done (2.3.0, PR #150) |
| [OPS-8](../archive/ops/OPS-8-refund-reject.md) | Refunds can be rejected; the Home refund banner opens Transactions | P2 | Done (2.3.0, PR #155) |
| [OPS-9](../archive/ops/OPS-9-level-test-wording.md) | Student screens say Level Test (`TERMS`), not "promotion test" | P3 | Done (2.3.0, PR #157) |
| [OPS-10](../archive/ops/OPS-10-moderation-claim.md) | A draft sent to moderation no longer locks out the second marker; tutors can send work to an assessor | P2 | Done (2.3.0, PR #161) |
| [OPS-11](../archive/ops/OPS-11-forgot-password.md) | Forgot password: emailed one-time link | P2 | Done (2.6.0); off until OPS-4 |
| [OPS-12](../archive/ops/OPS-12-super-admin-scope.md) | Super admin: which pages should show every centre | P2 | Done (2.6.0) |
| [OPS-13](../archive/ops/OPS-13-centre-admin-refunds.md) | Centre admins approve and reject refunds (not their own) | P1 | Done (2.6.0) |
| [OPS-14](OPS-14-demo-and-real-data.md) | Demo data apart from the real organisation: seed guard; at go-live demo logins off and demo data cleared | P0 | Part 1 done (2.6.0); part 2 at the move to production |
| [OPS-15](../archive/ops/OPS-15-seed-guard-flag-only.md) | Seed guard: only `settings.demo: true` counts as demo (slug fallback dropped) | P1 | Done (2.7.0) |
| [OPS-16](../archive/ops/OPS-16-number-sentence-checker.md) | Lesson-plan check reads number sentences that end in a full stop | P2 | Done (2.7.0) |
| [OPS-17](../archive/ops/OPS-17-approvals-waiting-for.md) | Approvals: requests the viewer can't decide are read-only, "Waiting for <role>" | P2 | Done (2.7.0) |
| [OPS-18](../archive/ops/OPS-18-parent-guide-gaps.md) | Parent guide: "Year level pending" and full sessions | P3 | Done (2.7.0) |
| [OPS-19](../archive/ops/OPS-19-seed-released-report.md) | Demo: one released session report for parent1@lms.com | P3 | Done (2.7.0) |
| [OPS-20](OPS-20-privacy-claims-before-production.md) | Check the COPPA claim and the other legal claims on `/privacy` and `/terms` | P1 | Todo, before production (owner: keep it on the demo) |
| [AUD-security-8](../archive/audit/README.md) | Launch hardening: demo logins off once a real centre exists, CSP report-only, Permissions-Policy, duplicate security headers (moved here when the audit was archived) | P3 | At go-live, with OPS-14 part 2 |
