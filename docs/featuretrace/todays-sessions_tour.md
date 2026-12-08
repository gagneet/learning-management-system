# FeatureTrace Tour: `todays-sessions`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:todays-sessions` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/todays-sessions.test.ts`, `tests/api/todays-sessions.test.ts (neverStarted, the "resolve" check)` |
| Files in chain | 7 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/supervisor/today/page.tsx`

> /dashboard/supervisor/today: Today in the centre. Every tutor's sessions today with room, seats, status and what's

**Data flow:** auth() (CENTER_ADMIN / CENTER_SUPERVISOR) → loadTodaysSessions(null, centre) → centreDay / runSheetChecks → table; open help count; refreshed every 60 s (centre-scoped)

**Related files:**
- `lib/tutoring/run-sheet.ts`
- `lib/tutoring/run-sheet-load.ts`
- `app/dashboard/tutor/my-day/page.tsx (the tutor's own run-sheet)`

---

**Step 2** — `app/dashboard/tutor/my-day/page.tsx`

> /dashboard/tutor/my-day: Today's Sessions, the tutor's run-sheet. Each session: what to do before (plans, labels,

**Data flow:** auth() (TEACHER) → loadTodaysSessions (own, today in centre zone) → runSheetChecks / rosterRows → page; refreshed every 60 s (centre-scoped)

**Related files:**
- `lib/tutoring/run-sheet.ts`
- `lib/tutoring/run-sheet-load.ts`
- `app/dashboard/tutor/page.tsx`

---

**Step 3** — `components/AutoRefresh.tsx`

> Re-renders a server page on an interval (router.refresh keeps scroll and open <details>).

---

**Step 4** — `components/tutoring/ResolveSession.tsx`

> WF-5: a session whose time passed without anyone pressing Start. Its tutor (session page) or a centre

**Data flow:** button → PUT /api/academic/sessions/[id] {status} (SCHEDULED → COMPLETED | CANCELLED, audited) → register page or router.refresh (centre-scoped)

**Related files:**
- `lib/tutoring/run-sheet.ts (neverStarted)`
- `app/dashboard/tutor/sessions/[id]/page.tsx`
- `app/dashboard/supervisor/today/page.tsx`

---

### ⚙️ Service Layer

**Step 5** — `lib/tutoring/run-sheet-load.ts`

> DB side of Today's Sessions: the tutor's sessions today (centre timezone) with plans, register and unmarked paper, plus open catch-ups.

**Data flow:** tutor + centre → Session (today, own) · CatchUpPackage (open, those students) → RunSheetSession[] (centre-scoped)

**Related files:**
- `lib/tutoring/run-sheet.ts`
- `app/dashboard/tutor/my-day/page.tsx`

---

### 🏛 Domain Layer

**Step 6** — `lib/tutoring/run-sheet.ts`

> Today's Sessions run-sheet rules: what each session needs before (plans, labels, absences, catch-ups) and after (register, paper).

**Data flow:** loadTodaysSessions rows → runSheetChecks / rosterRows / sheetSummary → TodaysSessions page (centre-scoped)

**Related files:**
- `lib/tutoring/run-sheet-load.ts`
- `app/dashboard/tutor/my-day/page.tsx`
- `lib/tutoring/my-day.ts (sessionPhase, upNext)`

---

### 🧪 Test Layer

**Step 7** — `tests/api/todays-sessions.test.ts`

> Today's Sessions run-sheet: what each of today's sessions needs before and after, and who is coming.

**Data flow:** tests → lib/tutoring/run-sheet.ts (checks, roster, upNext) + lib/tutoring/run-sheet-load.ts (centre-scoped)

**Related files:**
- `lib/tutoring/run-sheet.ts`
- `lib/tutoring/run-sheet-load.ts`
- `app/dashboard/tutor/my-day/page.tsx`

---
