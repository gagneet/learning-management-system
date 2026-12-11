// @featuretrace:visible-polls — AUD-performance-3 (P-M4): polls skip their ticks while the tab is hidden and catch up once on return.
// Layer: test
// Data flow: tests → lib/visible-interval.ts, lib/notification-poll.ts; source scan of every poller (global)
// Related: lib/visible-interval.ts
//          lib/notification-poll.ts
import { readFileSync } from "node:fs";
import { everyVisible } from "@/lib/visible-interval";
import { pollNotifications } from "@/lib/notification-poll";

/** A stand-in document: `hidden` plus real visibilitychange events. */
class FakeDocument extends EventTarget {
  hidden = false;
  setHidden(hidden: boolean) {
    this.hidden = hidden;
    this.dispatchEvent(new Event("visibilitychange"));
  }
}

let doc: FakeDocument;
/** Every timer a test starts is stopped after it, so none outlives its test. */
const stops: (() => void)[] = [];
const start = (stop: () => void) => (stops.push(stop), stop);
beforeEach(() => {
  vi.useFakeTimers();
  doc = new FakeDocument();
  vi.stubGlobal("document", doc);
});
afterEach(() => {
  stops.splice(0).forEach((stop) => stop());
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("everyVisible", () => {
  it("negative: a hidden tab does not tick", () => {
    const tick = vi.fn();
    start(everyVisible(tick, 30_000));
    doc.setHidden(true);
    vi.advanceTimersByTime(120_000);
    expect(tick).not.toHaveBeenCalled();
  });

  it("positive: a visible tab ticks at its interval; stop() ends it and removes the listener", () => {
    const tick = vi.fn();
    const stop = start(everyVisible(tick, 30_000));
    vi.advanceTimersByTime(90_000);
    expect(tick).toHaveBeenCalledTimes(3);
    stop();
    vi.advanceTimersByTime(90_000);
    doc.setHidden(true);
    vi.advanceTimersByTime(30_000);
    doc.setHidden(false);
    expect(tick).toHaveBeenCalledTimes(3);
  });

  it("edge: back to visible after missed ticks gives one immediate tick, not a burst, then the normal beat", () => {
    const tick = vi.fn();
    start(everyVisible(tick, 30_000));
    doc.setHidden(true);
    vi.advanceTimersByTime(300_000); // ten ticks missed
    doc.setHidden(false);
    expect(tick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(29_000);
    expect(tick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1_000);
    expect(tick).toHaveBeenCalledTimes(2);
  });

  it("edge: a quick switch away and back, with no tick missed, does not refresh", () => {
    const tick = vi.fn();
    start(everyVisible(tick, 30_000));
    doc.setHidden(true);
    vi.advanceTimersByTime(5_000);
    doc.setHidden(false);
    doc.setHidden(true);
    doc.setHidden(false);
    expect(tick).not.toHaveBeenCalled();
  });
});

describe("the bell's poll pauses when hidden", () => {
  const ok = () => ({ ok: true, status: 200, json: async () => ({ notifications: [] }) });

  it("negative: hidden → no fetch after the first", async () => {
    const get = vi.fn().mockResolvedValue(ok());
    start(pollNotifications({ get, every: 30_000, onData: vi.fn(), onUnauthorised: vi.fn() }));
    await vi.advanceTimersByTimeAsync(0);
    doc.setHidden(true);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("edge: visible again → one fetch at once; a 401 still stops the bell for good", async () => {
    const get = vi.fn().mockResolvedValueOnce(ok()).mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });
    const onUnauthorised = vi.fn();
    start(pollNotifications({ get, every: 30_000, onData: vi.fn(), onUnauthorised }));
    await vi.advanceTimersByTimeAsync(0);
    doc.setHidden(true);
    await vi.advanceTimersByTimeAsync(60_000);
    doc.setHidden(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(get).toHaveBeenCalledTimes(2);
    expect(onUnauthorised).toHaveBeenCalledTimes(1);
    doc.setHidden(true);
    await vi.advanceTimersByTimeAsync(60_000);
    doc.setHidden(false);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe("every poller goes through everyVisible", () => {
  it.each([
    "lib/notification-poll.ts",
    "components/AutoRefresh.tsx",
    "components/tutoring/TutorConsole.tsx",
    "app/dashboard/tutor/_home/MyDayClient.tsx",
  ])("%s has no bare setInterval", (file) => {
    const src = readFileSync(file, "utf8");
    expect(src).not.toMatch(/setInterval\(/);
    expect(src).toMatch(/everyVisible\(/);
  });
});
