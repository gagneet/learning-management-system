# FeatureTrace Tour: `notifications`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:notifications` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/consistency.test.ts`, `tests/api/notice-tones.test.ts`, `tests/api/notification-bell.test.ts`, `tests/api/notifications-helper.test.ts`, `tests/api/ui-primitives.test.ts`, `tests/api/unresolved-sessions-job.test.ts` |
| Files in chain | 10 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/NotificationBell.tsx`

> NOT-2: the bell. Token colours, an icon per type, severity in words, focus handling, new arrivals announced.

**Data flow:** NotificationProvider (GET /api/notifications every 30 s) → bell → POST /api/notifications/[id]/read, /read-all, DELETE (own rows; global)

**Related files:**
- `components/NotificationProvider.tsx`
- `components/notification-icons.ts (iconFor, shared with the student News card)`
- `lib/notifications.ts (templates, severityWord, newArrivalsText)`

---

**Step 2** — `components/notification-icons.ts`

> NOT-2: one icon per notification type, shared by the bell and the student News card (server-safe).

**Data flow:** notification type → lucide icon (global)

**Related files:**
- `components/NotificationBell.tsx`
- `components/student-home/NewsCard.tsx`

---

**Step 3** — `components/ui/Banner.tsx`

> Banner (page or record state) and FormMessage (the result of the action just taken), both from NOTICE_TONES.

**Data flow:** lib/design/tokens.ts NOTICE_TONES → tailwind `notice-*` → Banner / FormMessage (global)

**Related files:**
- `components/tutoring/GroupSizeWarning.tsx`
- `components/templates/SaveStatus.tsx`
- `tasks/notifications/README.md (which one for which situation)`

---

### 🔌 Router Layer

**Step 4** — `app/api/notifications/route.ts`

> The bell's API: read and clear your own notifications. NOT-1: no POST (rows come only from lib/notifications-db.ts).

**Data flow:** components/NotificationProvider.tsx → GET / DELETE /api/notifications → prisma.notification (own rows only; global)

**Related files:**
- `lib/notifications-db.ts`

---

### ⚙️ Service Layer

**Step 5** — `lib/notification-poll.ts`

> R2-14: the bell's poll stops on 401 (signed out or session expired) instead of failing every 30 s.

**Data flow:** GET /api/notifications every `every` ms → onData; 401 → stop + onUnauthorised (global)

**Related files:**
- `components/NotificationProvider.tsx`

---

**Step 6** — `lib/notifications-db.ts`

> NOT-1: the one server path that writes notification rows (template title, message, link, priority).

**Data flow:** routes, lib services, scheduled jobs → notify / notifyAll → prisma.notification rows (global; callers pass recipients from their own centre)

**Related files:**
- `lib/notifications.ts (templates, client-safe)`

---

### 🏛 Domain Layer

**Step 7** — `lib/notifications.ts`

> Notification templates (client-safe): title, message, in-app link and priority per type.

**Data flow:** lib/notifications-db.ts notify / notifyAll → createNotification(type, userId, data) → prisma.notification rows (global templates)

**Related files:**
- `lib/notifications-db.ts (the only writer)`
- `scripts/remindUnresolvedSessions.ts (WF-5: SESSION_UNRESOLVED, SESSIONS_UNRESOLVED_CENTRE)`

---

### 🧪 Test Layer

**Step 8** — `tests/api/notice-tones.test.ts`

> NOT-3: one set of notice colours (NOTICE_TONES) behind Banner and FormMessage; no hand-written alert lines.

**Data flow:** tests → lib/design/tokens.ts NOTICE_TONES · components/ui/Banner.tsx (Banner, FormMessage) · static scan of app/, components/ (global)

**Related files:**
- `components/ui/Banner.tsx`
- `lib/design/tokens.ts`

---

**Step 9** — `tests/api/notification-bell.test.ts`

> NOT-2: the bell's words, icons, severity and new-arrival announcement.

**Data flow:** tests → lib/notifications.ts (templates, severityWord, newArrivalsText) · components/NotificationBell.tsx (iconFor, NotificationItem) (global)

**Related files:**
- `components/NotificationBell.tsx`
- `lib/notifications.ts`

---

**Step 10** — `tests/api/notifications-helper.test.ts`

> NOT-1: every notification row is written by notify()/notifyAll(), each type links in-app.

**Data flow:** tests → lib/notifications-db.ts (mocked Prisma) · static scan of app/, lib/, scripts/ (global)

**Related files:**
- `lib/notifications-db.ts`
- `lib/notifications.ts`

---
