// @featuretrace:tutoring-presence — Tests for the client presence rules (which event to send when).
// Layer: test
// Data flow: tests → lib/tutoring/presence.ts (global)
// Related: lib/tutoring/presence.ts
//          components/tutoring/PresenceReporter.tsx
import { HEARTBEAT_INTERVAL_MS, presenceEvent } from "@/lib/tutoring/presence";

describe("presenceEvent", () => {
  it("sends JOIN when the page opens visible, nothing when it opens hidden", () => {
    expect(presenceEvent("open", true)).toBe("JOIN");
    expect(presenceEvent("open", false)).toBeNull();
  });

  it("heartbeats only while the page is visible", () => {
    expect(presenceEvent("tick", true)).toBe("HEARTBEAT");
    expect(presenceEvent("tick", false)).toBeNull();
  });

  it("hiding the tab ends active time; showing it again restarts without counting the gap", () => {
    expect(presenceEvent("hidden", true)).toBe("DISCONNECT");
    expect(presenceEvent("visible", false)).toBe("RECONNECT");
  });

  it("ignores visibility signals that do not change anything", () => {
    expect(presenceEvent("hidden", false)).toBeNull();
    expect(presenceEvent("visible", true)).toBeNull();
  });

  it("sends LEAVE on close", () => {
    expect(presenceEvent("close", true)).toBe("LEAVE");
    expect(presenceEvent("close", false)).toBe("LEAVE");
  });

  it("heartbeats often enough that the server's 120 s gap rule never drops active time", () => {
    expect(HEARTBEAT_INTERVAL_MS).toBeLessThan(120_000 / 2);
  });
});
