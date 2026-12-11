# FeatureTrace Tour: `visible-polls`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:visible-polls` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/consistency.test.ts, tests/api/visible-interval.test.ts`, `tests/api/visible-interval.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/_home/MyDayClient.tsx`

> AUD-performance-3: the 60 s re-read goes through everyVisible.

**Data flow:** initial getTutorMyDayData → GET /api/academic/tutor/my-day (60 s) + GET /api/v1/lesson-marking-queue → MyDayView

**Related files:**
- `app/dashboard/tutor/_home/MyDayView.tsx`
- `app/dashboard/tutor/_home/MyDayPage.tsx`
- `lib/academic/tutor-actions.ts`

---

**Step 2** — `components/AutoRefresh.tsx`

> AUD-performance-3: no refresh while the tab is hidden; one on return.

**Data flow:** everyVisible → router.refresh() of the page's own server render (scope = the page's)

---

**Step 3** — `components/tutoring/TutorConsole.tsx`

> AUD-performance-3: the 15 s live refresh skips while the tab is hidden (everyVisible).

**Data flow:** console page props → POST visits, PATCH help-requests, POST tutor-notes, PUT session status, POST reopen,

**Related files:**
- `lib/tutoring/console.ts`
- `components/tutoring/ConsoleParts.tsx`
- `app/dashboard/tutor/sessions/[id]/live/page.tsx`
- `components/tutoring/PlanEditor.tsx`

---

### ⚙️ Service Layer

**Step 4** — `lib/notification-poll.ts`

> AUD-performance-3: no poll while the tab is hidden; one on return (lib/visible-interval.ts).

**Data flow:** GET /api/notifications every `every` ms while visible → onData; 401 → stop + onUnauthorised (global)

**Related files:**
- `components/NotificationProvider.tsx`
- `lib/visible-interval.ts`

---

### 🏛 Domain Layer

**Step 5** — `lib/visible-interval.ts`

> AUD-performance-3 (P-M4): one timer rule for every poll: no ticks while the tab is hidden.

**Data flow:** setInterval + document visibilitychange → tick (the caller's fetch or router.refresh) (global)

**Related files:**
- `lib/notification-poll.ts (bell, 30 s)`
- `components/AutoRefresh.tsx (Supervisor Today, Today's Sessions, student session page)`
- `components/tutoring/TutorConsole.tsx (live console, 15 s)`
- `app/dashboard/tutor/_home/MyDayClient.tsx (Tutor Home, 60 s)`

---

### 🧪 Test Layer

**Step 6** — `tests/api/visible-interval.test.ts`

> AUD-performance-3 (P-M4): polls skip their ticks while the tab is hidden and catch up once on return.

**Data flow:** tests → lib/visible-interval.ts, lib/notification-poll.ts; source scan of every poller (global)

**Related files:**
- `lib/visible-interval.ts`
- `lib/notification-poll.ts`

---
