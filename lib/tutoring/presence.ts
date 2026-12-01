// @featuretrace:tutoring-presence — Which presence event the student's browser sends, and when.
// Layer: domain
// Data flow: PresenceReporter (browser signals) → presenceEvent → POST /api/academic/sessions/presence (global)
// Related: components/tutoring/PresenceReporter.tsx
//          app/api/academic/sessions/presence/route.ts
// Tests: tests/api/tutoring-presence-client.test.ts

export type PresenceEvent = "JOIN" | "HEARTBEAT" | "DISCONNECT" | "RECONNECT" | "LEAVE";
export type PresenceSignal = "open" | "tick" | "hidden" | "visible" | "close";

/** Well inside the server's 120 s gap rule, so a late tick still counts. */
export const HEARTBEAT_INTERVAL_MS = 30_000;

/**
 * Active time only accrues between HEARTBEATs (server rule), so a hidden tab sends DISCONNECT and
 * stops ticking; coming back sends RECONNECT, which restarts the clock without counting the gap.
 */
export function presenceEvent(signal: PresenceSignal, visible: boolean): PresenceEvent | null {
  switch (signal) {
    case "open":
      return visible ? "JOIN" : null;
    case "tick":
      return visible ? "HEARTBEAT" : null;
    case "hidden":
      return visible ? "DISCONNECT" : null;
    case "visible":
      return visible ? null : "RECONNECT";
    case "close":
      return "LEAVE";
  }
}
