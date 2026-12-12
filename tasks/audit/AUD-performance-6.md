# AUD-performance-6: notifications index and select (P-M9)

Status: In review: PR #257

## Goal
The bell's poll, the most frequent request in the app, stays cheap as notices pile up.

## Finding (verified against master d189f93)
- `app/api/notifications/route.ts` GET: `where { userId }`, `orderBy createdAt desc`, `take 50`, no `select` (full rows,
  incl. `data`). Polled every 30 s per visible tab.
- `lib/student-news.ts`: `where { userId, read: false }`, `orderBy createdAt desc`, `take 3` (already has a `select`).
- Indexes: `[userId]`, `[read]`, `[createdAt]`, `[type, settledAt]`; none serves "one user, newest first". Still true.
- No delete job: still true. Pruning is out of scope here (needs an owner decision on how long notices are kept).

## Scope
- `@@index([userId, createdAt])` and migration `20261217090000_notification_user_created_index`, written with
  `prisma migrate diff` (no database). Plain `CREATE INDEX`, not `CONCURRENTLY`: Prisma runs the file as one script
  (CONCURRENTLY can't run in a transaction block, and a failed one leaves an INVALID index), and the table is small.
- GET selects only what `NotificationBell` reads: id, type, title, message, link, read, priority, createdAt, settledAt.
- `[userId]` is now redundant (left prefix of the new index) but kept: schema changes are additive only.
- P-L2 (settle JSON scan): no action, as the report says.

## Tests (`tests/api/notifications-poll.test.ts`, mocked auth and Prisma)
- Neg: the select has exactly the bell's fields (no `data`, `userId`, `updatedAt`); signed out → 401, no read.
- Pos: own rows, newest first, response shape `{ notifications, count }` unchanged.
- Edge: more than 50 → `take: 50` newest first; the schema and a migration carry the index.
