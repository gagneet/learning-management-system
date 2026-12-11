// @featuretrace:notifications — R2-14: the bell's poll stops on 401 (signed out or session expired) instead of failing every 30 s.
// @featuretrace:visible-polls — AUD-performance-3: no poll while the tab is hidden; one on return (lib/visible-interval.ts).
// Layer: service
// Data flow: GET /api/notifications every `every` ms while visible → onData; 401 → stop + onUnauthorised (global)
// Related: components/NotificationProvider.tsx
//          lib/visible-interval.ts
// Tests: tests/api/consistency.test.ts, tests/api/visible-interval.test.ts
import { everyVisible } from "@/lib/visible-interval";

interface PollResponse {
  ok: boolean;
  status: number;
  json(): Promise<{ notifications?: unknown[] }>;
}

/** Polls now and every `every` ms while the tab is visible; returns stop(). A 401 stops the poll and calls onUnauthorised once. */
export function pollNotifications<T>({
  get, every, onData, onUnauthorised,
}: { get: () => Promise<PollResponse>; every: number; onData: (list: T[]) => void; onUnauthorised: () => void }): () => void {
  let stopped = false;
  const stop = () => {
    stopped = true;
    stopTimer();
  };
  const tick = async () => {
    if (stopped) return;
    try {
      const res = await get();
      if (stopped) return;
      if (res.status === 401) {
        stop();
        onUnauthorised();
      } else if (res.ok) {
        onData(((await res.json()).notifications ?? []) as T[]);
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  };
  const stopTimer = everyVisible(tick, every);
  void tick();
  return stop;
}
