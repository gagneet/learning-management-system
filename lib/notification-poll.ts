// @featuretrace:notifications — R2-14: the bell's poll stops on 401 (signed out or session expired) instead of failing every 30 s.
// Layer: service
// Data flow: GET /api/notifications every `every` ms → onData; 401 → stop + onUnauthorised (global)
// Related: components/NotificationProvider.tsx
// Tests: tests/api/consistency.test.ts

interface PollResponse {
  ok: boolean;
  status: number;
  json(): Promise<{ notifications?: unknown[] }>;
}

/** Polls now and every `every` ms; returns stop(). A 401 stops the poll and calls onUnauthorised once. */
export function pollNotifications<T>({
  get, every, onData, onUnauthorised,
}: { get: () => Promise<PollResponse>; every: number; onData: (list: T[]) => void; onUnauthorised: () => void }): () => void {
  let stopped = false;
  const stop = () => {
    stopped = true;
    clearInterval(timer);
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
  const timer = setInterval(tick, every);
  void tick();
  return stop;
}
