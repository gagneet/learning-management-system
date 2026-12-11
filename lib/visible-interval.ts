// @featuretrace:visible-polls — AUD-performance-3 (P-M4): one timer rule for every poll: no ticks while the tab is hidden.
// Layer: domain
// Data flow: setInterval + document visibilitychange → tick (the caller's fetch or router.refresh) (global)
// Related: lib/notification-poll.ts (bell, 30 s)
//          components/AutoRefresh.tsx (Supervisor Today, Today's Sessions, student session page)
//          components/tutoring/TutorConsole.tsx (live console, 15 s)
//          app/dashboard/tutor/_home/MyDayClient.tsx (Tutor Home, 60 s)
// Tests: tests/api/visible-interval.test.ts

/**
 * Calls `tick` every `ms` while the page is visible; returns stop(). Ticks that fall due while the tab is hidden are
 * skipped, and if any was skipped, one tick runs as soon as the tab is visible again (one, not one per missed tick).
 * Without a `document` (server, tests) it is a plain interval.
 */
export function everyVisible(tick: () => unknown, ms: number): () => void {
  const doc = typeof document === "undefined" ? null : document;
  let missed = false;
  const timer = setInterval(() => {
    if (doc?.hidden) missed = true;
    else void tick();
  }, ms);
  const onVisibility = () => {
    if (doc?.hidden || !missed) return;
    missed = false;
    void tick();
  };
  doc?.addEventListener("visibilitychange", onVisibility);
  return () => {
    clearInterval(timer);
    doc?.removeEventListener("visibilitychange", onVisibility);
  };
}
