# NOT-10 Notifications follow the data

**Status (2026-12-11):** Todo. Reported by the owner: the teacher's bell showed 3 "Help requested" notifications while the
live room showed 2 help requests. "The notifications and alerts should be generated from the data, and not be created as data in the seed."

## Found (database, 2026-12-11)
- The seed never deletes `Notification`: 81 rows back to 2026-12-09 survive every re-seed (users keep their ids), and
  their links point at help requests that no longer exist.
- The seed writes help requests directly (`prisma/seed-demo-extras.ts`, `prisma/seed.ts` `helpRequest.create(Many)`),
  bypassing the route that notifies, so the seeded live room's open help requests are not in the tutor's bell.
- A `HELP_REQUEST` notification stays unread after the request is acknowledged, resolved or cancelled (including
  `closeHelpForEndedSessions`). Approval notices (role change, refund, lesson suggestion) likely behave the same.
- E2E runs against the demo database add more (expected; the re-seed after a run must clean them).

## Scope
1. One domain function raises a help request and notifies (extract it from `app/api/academic/help-requests/route.ts`
   if it is not one already); the route and the seed both call it. The seed creates no `Notification` rows by itself:
   every demo notification comes from the same event functions the app uses.
2. The seed clears `Notification` with the other tables (demo only; the seed guard already protects real data).
3. Actionable notifications settle when their item is dealt with: a help request leaving PENDING (acknowledged, in
   progress, resolved, cancelled, closed with its session) marks its `HELP_REQUEST` notifications read for every
   recipient; an approval decided marks its "waiting for you" notifications read for the other deciders. One helper in
   `lib/notifications-db.ts` (match on `type` + the id in `data`; no schema change unless a key is missing), called
   from each state change. List every template as actionable or informational in `tasks/notifications/README.md`.
4. Bell: a notification whose item no longer exists opens the item's list, not a 404 (or is not shown).

## Tests
- Negative: settling one help request's notifications leaves other requests' and other users' untouched; informational
  notifications are never auto-read.
- Positive: raise → the tutor gets one; resolve/acknowledge/cancel/session end → it is read; the seeded live room's
  open help requests equal the tutor's unread HELP_REQUEST notifications.
- Edge: two tutors notified for one request, one acknowledges → read for both; seeding twice leaves no stale rows.
