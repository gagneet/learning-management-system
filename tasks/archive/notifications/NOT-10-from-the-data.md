# NOT-10 Notifications follow the data

**Status (2026-12-11):** Done (2.8.0, PR #215). Reported by the owner: the teacher's bell showed 3 "Help requested" notifications while the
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

## Done (2026-12-11)
- `lib/help-requests-db.ts`: `raiseHelpRequest` (request + work record + the tutor's notice; the POST route and the seed)
  and `moveHelpRequests` (every later change: PATCH, end for one student, end for all, the expiry check). It updates with
  `updateManyAndReturn` and settles the changed requests' `HELP_REQUEST` notices in the same transaction when the status
  leaves `PENDING`. A reply alone does not settle.
- `settleNotifications(type, key, ids, db?)` in `lib/notifications-db.ts`; `type` is limited to `SETTLED_TYPES`
  (`HELP_REQUEST`, `LESSON_SUGGESTION_RECEIVED`, `SESSION_UNRESOLVED`), so information can't be auto-read. Matching needs
  no schema change (every settled type already kept its item id in `data`); the "Done" label needs `settledAt` (below).
- Lesson suggestions: `notifySuggestionDecided` settles the arrival notice for every decider. `SESSION_UNRESOLVED`
  settles when the session leaves Scheduled (session PUT).
- Owner addition (2026-12-11), replacing scope 4: an item gone or already dealt with says so in the page.
  - Gone: a help request (or another centre's) → **Help Requests** `?gone=1` with an info Banner `HELP_GONE`; an approval
    → **Approvals** with `APPROVAL_GONE`; a session (`SESSION_UNRESOLVED`) → **My Sessions** `?gone=1` with `SESSION_GONE`.
  - Dealt with: a Helped or Cancelled request shows a success Banner "Already dealt with: resolved by {name} at {time}"
    (`helpDealtWith`, from the timeline, centre time) on the tutor queue and the supervisor detail page; status buttons
    are already hidden for a closed request (the reply box stays: replies after Helped are a feature). A decided approval
    opened from its notice is shown even outside the Waiting tab, with "Already dealt with: approved|declined by … at …"
    (`approvalDealtWith`), and cannot be decided again. A session's page shows its own status, so no banner there.
  - Bell: `Notification.settledAt` (new nullable column, additive migration) set by `settleNotifications`; a settled
    notice shows **Done** (CheckCircle2 icon + word) instead of its severity word.
  - Tests: tests/api/notifications-dealt-with.test.ts (negative: open items show no banner and no Done).
- Seed: clears `Notification`; the live rooms raise help through `raiseHelpRequest`. The two old direct
  `helpRequest.createMany` blocks in `prisma/seed.ts` are gone (one never ran: no session was LIVE at that point; the other
  put an "SLA breached" request on today's 10:00 session, which the expiry check cancelled as soon as it ended).

## What the plan got wrong
- Refund and role-change approvals send no notification, so there was nothing to settle; only `LESSON_SUGGESTION_RECEIVED`
  is a "waiting for you" notice. The full classification is in the README.
- The term history (`seed-demo-term.ts`, `seed-skill-tutors.ts`) has no help requests, so there was nothing to
  raise-then-settle; only the live rooms have them.

## Left for later (listed in the README)
- `TICKET_ASKED`, `ASSESSMENT_READY_FOR_PROMOTION`, `ASSESSMENT_LESSON_SUBMITTED` are actionable but do not settle yet.
- Seeded data the app would normally have notified about, still without notices: the released session report for
  `parent1@` (`notifyReleased` would also email the parent), staff ticket replies (`TICKET_REPLY`), placements ready for a
  promotion test and lessons submitted for marking.
