# OPS-1 Upgrade nodemailer (all open Dependabot alerts)

**Status (2026-12-10):** In review: PR #TBD. Release as 2.2.2.

## Seen (2026-12-10)
Every open alert on master is `nodemailer` (direct dependency, `^7.0.13`): 4 high, 15 medium, 1 low. The highest fix is
10.1.4 (address parser). Only `lib/email.ts` imports it (session reports, invitations).

## Scope
- `nodemailer` → latest 10.x (≥ 10.1.4); `@types/nodemailer` to match.
- `next-auth` 5.0.0-beta.32 declares an optional peer `nodemailer ^7.0.7 || ^8.0.5` for its email provider, which this app
  does not use (credentials only). Check `npm ci` passes without `--legacy-peer-deps`; if not, add an `overrides` entry and
  say why in `package.json`'s neighbouring docs (CLAUDE.md pins section).
  Found: `npm ci`/`npm install` pass anyway (the peer is optional), but `npm ls` exits 1 with "invalid"; the override fixes that.
- `@types/nodemailer` removed: 10.x ships its own declarations (`Transporter` still exported).
- Changelogs 8–10: breaking changes are `NoAuth` → `ENOAUTH`, TLS checks on remote content fetches, Node ≥ 20. None
  touches `createTransport`/`sendMail` as `lib/email.ts` uses them.
- Read the 8.x–10.x changelogs for API changes used by `lib/email.ts` (`createTransport`, `sendMail`).

## Tests (tests/api/email.test.ts)
- Negative: `sendEmail()` with no host is still a no-op; an address with CRLF is refused.
- Positive: `sendEmail()` builds the transport with host, port, auth and `from` (mock `nodemailer.createTransport`).
- Edge: `EMAIL_SERVER_PORT` 465 sets `secure: true`, 587 does not.
- After merge: Dependabot shows 0 open alerts.
