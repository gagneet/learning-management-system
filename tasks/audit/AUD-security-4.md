# AUD-security-4: status changes are compare-and-set

Status: In review: PR #246

Findings: B-M1, B-M3 ([reports/security-part-B.md](reports/security-part-B.md)). Both checked against master at 2.11.0
and confirmed: the session PUT wrote `where: { id }` and the help PATCH passed `{ id }` to `moveHelpRequests`, after
validating the transition against a status read earlier.

## Goal
Two people (or a person and a job) changing the same session or help request at once can't skip or reverse a state.

## Scope
- `PUT /api/academic/sessions/[sessionId]` (also `PUT /api/sessions/[id]`, which forwards to it): `tx.session.update`
  with `where: { id, status: <status read> }`. No row → Prisma P2025 → the transaction rolls back (no end-for-all, no
  settled notices) → 409 "This session changed meanwhile. Reload and try again." No audit row, no catch-ups.
  Applies to every PUT, not only status changes: a tutor's title or time edit validated against LIVE must not land
  after the session ended meanwhile (it would slip past the AUD-security-5 freeze).
- `PATCH /api/v1/help-requests/[id]` (and `/api/academic/...`): `moveHelpRequests(tx, { id, status: <status read> }, …)`;
  no id back → 409 "This help request changed meanwhile. Reload and try again.", no audit. Also for reply-only edits.
- Both screens that call these routes (`ResolveSession`, `HelpRequestActions`) already show the `error` text.

## Tests (`tests/api/status-compare-and-set.test.ts`)
- neg: session SCHEDULED read, cancelled meanwhile, then End for all → 409, no audit, no catch-ups.
- neg: a reply to a help request resolved meanwhile → 409.
- pos: SCHEDULED → LIVE writes with `{ id, status: "SCHEDULED" }`; help PENDING → IN_PROGRESS writes with `{ id, status: "PENDING" }`.
- edge: help request cancelled by end-for-student meanwhile, then tutor "Helping now" → 409, stays cancelled.
- edge: a title-only PUT is conditional too; other database errors still answer 500.

## Not in scope
- No UI or role guide change: the screens already show the 409 text.
