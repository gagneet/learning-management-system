# AUD-performance-3: polls pause when the tab is hidden (P-M4)

Status: Done (2.9.0, PR #227) (based on #220)

## Goal
A background tab stops polling. Coming back to it refreshes once, at once.

## Finding (verified against master 9714bab)
- Bell: `lib/notification-poll.ts` (30 s, every signed-in page). Tutor Home: `MyDayClient.tsx` (60 s).
  Live console: `TutorConsole.tsx` `router.refresh()` (15 s). `AutoRefresh.tsx`: Supervisor Today (60 s), Today's
  Sessions (`/dashboard/tutor/my-day`, 60 s) and the student session page (30 s). None checked `document.hidden`.
- Not pollers: `IdleSignOut`, `MultiStudentVideoGrid` (local timers, no requests). `PresenceReporter` already reports
  hidden/visible itself and is left alone: its heartbeat is how the tutor sees a student's tab is away.

## Scope
- New `lib/visible-interval.ts`: `everyVisible(tick, ms)` → stop(). A tick that falls due while hidden is skipped; if any
  was skipped, one tick runs on `visibilitychange` to visible. No `document` → a plain interval.
- The bell, `AutoRefresh`, the console and My Day use it. The bell still polls once on load, and a 401 still stops it.
- Tutor role guide: Home and the console say they refresh while the tab is showing.
- Not done: `SessionProvider` fetching `/api/auth/session` on mount. Removing that means passing `auth()` from the root
  layout, which makes every public page dynamic; that belongs with the static/dynamic decision in AUD-performance-8.

## Tests (`tests/api/visible-interval.test.ts`, fake timers and a fake `document`)
- Neg: hidden → no tick; the bell makes no fetch after its first.
- Pos: visible → ticks at its interval; stop() ends it and drops the listener.
- Edge: ten missed ticks → one immediate tick on return, then the normal beat; a quick switch with no missed tick
  → none; a 401 on the return fetch stops the bell for good. Source scan: the four pollers have no bare `setInterval`.
