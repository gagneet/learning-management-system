# FeatureTrace Tour: `notifications`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:notifications` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `ActivityLog`, `HelpRequest`, `Notification` |
| Test files | `tests/api/confirm-button.test.ts`, `tests/api/consistency.test.ts, tests/api/visible-interval.test.ts`, `tests/api/error-pages.test.ts`, `tests/api/notice-tones.test.ts`, `tests/api/notification-bell.test.ts`, `tests/api/notifications-helper.test.ts`, `tests/api/notifications-helper.test.ts, tests/api/notifications-poll.test.ts`, `tests/api/notifications-settle.test.ts`, `tests/api/notifications-settle.test.ts, tests/api/help-requests.test.ts`, `tests/api/ui-primitives.test.ts`, `tests/api/unresolved-sessions-job.test.ts`, `tests/api/wcag-media-motion.test.ts (done message stays mounted)` |
| Files in chain | 21 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/error.tsx`

> NOT-5: a crash inside the dashboard shows the same safe page, inside the sidebar and header.

**Data flow:** render error under app/dashboard → this boundary (the dashboard layout stays) → app/error.tsx's page (global)

**Related files:**
- `app/error.tsx`

---

**Step 2** — `app/error.tsx`

> NOT-5: a crash shows plain words, Try again and Home; never the error text.

**Data flow:** render error → this boundary → reset() or /dashboard (which sends each role to its Home); digest to the console only (global)

**Related files:**
- `app/not-found.tsx`
- `components/ui/Banner.tsx`

---

**Step 3** — `app/not-found.tsx`

> NOT-5: a bad address shows plain words and a way back (the reader's Home, Help, or Sign in).

**Data flow:** unknown route / notFound() → session role → roleHome() link (global)

**Related files:**
- `app/error.tsx`
- `lib/navigation.ts (roleHome)`

---

**Step 4** — `components/NotificationBell.tsx`

> NOT-2: the bell. Token colours, an icon per type, severity in words, focus handling, new arrivals announced.

**Data flow:** NotificationProvider (GET /api/notifications every 30 s) → bell → POST /api/notifications/[id]/read, /read-all, DELETE (own rows; global)

**Related files:**
- `components/NotificationProvider.tsx`
- `components/notification-icons.ts (iconFor, shared with the student News card)`
- `lib/notifications.ts (templates, severityWord, newArrivalsText)`

---

**Step 5** — `components/notification-icons.ts`

> NOT-2: one icon per notification type, shared by the bell and the student News card (server-safe).

**Data flow:** notification type → lucide icon (global)

**Related files:**
- `components/NotificationBell.tsx`
- `components/student-home/NewsCard.tsx`

---

**Step 6** — `components/ui/Banner.tsx`

> Banner (page or record state) and FormMessage (the result of the action just taken), both from NOTICE_TONES.

**Data flow:** lib/design/tokens.ts NOTICE_TONES → tailwind `notice-*` → Banner / FormMessage (global)

**Related files:**
- `components/tutoring/GroupSizeWarning.tsx`
- `components/templates/SaveStatus.tsx`
- `tasks/notifications/README.md (which one for which situation)`

---

**Step 7** — `components/ui/ConfirmButton.tsx`

> ConfirmButton: a one-way action asks "Are you sure?" in place (NOT-4), never window.confirm.

**Data flow:** first press → question + "Yes, …" / "Keep" (warning tone from NOTICE_TONES) → onConfirm (global)

**Related files:**
- `components/ui/Banner.tsx`
- `tasks/notifications/README.md (which one for which situation)`

---

### 🔌 Router Layer

**Step 8** — `app/api/notifications/route.ts`

> The bell's API: read and clear your own notifications. NOT-1: no POST (rows come only from lib/notifications-db.ts).

**Data flow:** components/NotificationProvider.tsx → GET / DELETE /api/notifications → prisma.notification (own rows only; global)

**Related files:**
- `lib/notifications-db.ts`

---

### ⚙️ Service Layer

**Step 9** — `lib/help-requests-db.ts`

> NOT-10: raising notifies the session tutor; leaving Waiting settles that notice for everyone told.

**Data flow:** POST /api/academic/help-requests, prisma/seed-demo-extras.ts → raiseHelpRequest → HelpRequest + recordWork + notify (tutor)

**Related files:**
- `lib/help-requests.ts (states and transitions, client-safe)`
- `lib/notifications-db.ts (notify, settleNotifications)`
- `lib/tutoring/session-end.ts, lib/tutoring/session-expiry.ts`

**Tables:** `HelpRequest`, `ActivityLog`, `Notification`

---

**Step 10** — `lib/notification-poll.ts`

> R2-14: the bell's poll stops on 401 (signed out or session expired) instead of failing every 30 s.

**Data flow:** GET /api/notifications every `every` ms while visible → onData; 401 → stop + onUnauthorised (global)

**Related files:**
- `components/NotificationProvider.tsx`
- `lib/visible-interval.ts`

---

**Step 11** — `lib/notifications-db.ts`

> NOT-1: the one server path that writes notification rows (template title, message, link, priority).

**Data flow:** routes, lib services, scheduled jobs → notify / notifyAll → prisma.notification rows (global; callers pass recipients from their own centre)

**Related files:**
- `lib/notifications.ts (templates, client-safe; SETTLED_TYPES)`
- `lib/help-requests-db.ts (help requests raised and moved on)`

---

### 🏛 Domain Layer

**Step 12** — `lib/notifications.ts`

> Notification templates (client-safe): title, message, in-app link and priority per type.

**Data flow:** lib/notifications-db.ts notify / notifyAll → createNotification(type, userId, data) → prisma.notification rows (global templates)

**Related files:**
- `lib/notifications-db.ts (the only writer)`
- `scripts/remindUnresolvedSessions.ts (WF-5: SESSION_UNRESOLVED, SESSIONS_UNRESOLVED_CENTRE)`
- `lib/curriculum/lesson-suggestions.ts (LP-15: LESSON_SUGGESTION_RECEIVED, LESSON_SUGGESTION_DECIDED)`
- `lib/help-requests-db.ts (NOT-10: HELP_REQUEST raised and settled)`
- `lib/rewards/redemptions.ts (AUD-ui-2: REDEMPTION_WAITING, REDEMPTION_DECIDED, CHILD_REDEMPTION_DECIDED)`

---

### 🧪 Test Layer

**Step 13** — `tests/api/confirm-button.test.ts`

> NOT-4: one-way actions ask in place (ConfirmButton), never with window.confirm.

**Data flow:** tests → components/ui/ConfirmButton.tsx (confirmStep, initial render) · static scan of app/, components/ (global)

**Related files:**
- `components/ui/ConfirmButton.tsx`

---

**Step 14** — `tests/api/empty-states.test.ts`

> NOT-8: empty areas say "No X yet." in text-ink-2, with no blame and no jargon.

**Data flow:** tests → static scan of app/, components/ (global)

**Related files:**
- `components/list/EmptyState.tsx`
- `tasks/archive/notifications/NOT-8-empty-states.md`

---

**Step 15** — `tests/api/error-pages.test.ts`

> NOT-5: a crash or a bad address shows a page in the house style with a way back.

**Data flow:** tests → app/error.tsx, app/not-found.tsx (auth mocked) (global)

**Related files:**
- `app/error.tsx`
- `app/not-found.tsx`

---

**Step 16** — `tests/api/notice-tones.test.ts`

> NOT-3: one set of notice colours (NOTICE_TONES) behind Banner and FormMessage; no hand-written alert lines.

**Data flow:** tests → lib/design/tokens.ts NOTICE_TONES · components/ui/Banner.tsx (Banner, FormMessage) · static scan of app/, components/ (global)

**Related files:**
- `components/ui/Banner.tsx`
- `lib/design/tokens.ts`

---

**Step 17** — `tests/api/notification-bell.test.ts`

> NOT-2: the bell's words, icons, severity and new-arrival announcement.

**Data flow:** tests → lib/notifications.ts (templates, severityWord, newArrivalsText) · components/NotificationBell.tsx (iconFor, NotificationItem) (global)

**Related files:**
- `components/NotificationBell.tsx`
- `lib/notifications.ts`

---

**Step 18** — `tests/api/notifications-dealt-with.test.ts`

> NOT-10: opening a notice whose item is gone or already dealt with says so in the page; the bell shows "Done".

**Data flow:** tests → lib/help-requests.ts helpDealtWith · lib/approvals.ts approvalDealtWith · HelpQueue (gone → list) · NotificationItem (global)

**Related files:**
- `components/help/HelpQueue.tsx`
- `app/dashboard/supervisor/governance/approvals/page.tsx`
- `components/NotificationBell.tsx`

---

**Step 19** — `tests/api/notifications-helper.test.ts`

> NOT-1: every notification row is written by notify()/notifyAll(), each type links in-app.

**Data flow:** tests → lib/notifications-db.ts (mocked Prisma) · static scan of app/, lib/, scripts/ (global)

**Related files:**
- `lib/notifications-db.ts`
- `lib/notifications.ts`

---

**Step 20** — `tests/api/notifications-poll.test.ts`

> AUD-performance-6 (P-M9): the bell's poll reads only the fields the bell shows, newest 50, on a [userId, createdAt] index.

**Data flow:** tests → app/api/notifications/route.ts GET (mocked auth and Prisma) · prisma/schema.prisma, prisma/migrations (static) (global)

**Related files:**
- `app/api/notifications/route.ts`
- `components/NotificationBell.tsx`

---

**Step 21** — `tests/api/notifications-settle.test.ts`

> NOT-10: notices follow the data. Raised by the app's own functions (also in the seed), read once the item is dealt with.

**Data flow:** tests → lib/notifications-db.ts settleNotifications · lib/help-requests-db.ts raise/move · PATCH help request · seed live room (mocked Prisma) (global)

**Related files:**
- `lib/notifications-db.ts`
- `lib/help-requests-db.ts`
- `lib/curriculum/lesson-suggestions.ts`
- `prisma/seed-demo-extras.ts`

---
