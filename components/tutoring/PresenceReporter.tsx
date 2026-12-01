"use client";
// @featuretrace:tutoring-presence — Invisible reporter: sends JOIN/HEARTBEAT/DISCONNECT/RECONNECT/LEAVE for a live enrolment.
// Layer: frontend
// Data flow: browser visibility + timer → presenceEvent → POST /api/academic/sessions/presence (centre-scoped)
// Related: lib/tutoring/presence.ts
//          app/dashboard/student/layout.tsx
// Tests: tests/api/tutoring-presence-client.test.ts
import { useEffect } from "react";
import { HEARTBEAT_INTERVAL_MS, presenceEvent, type PresenceEvent, type PresenceSignal } from "@/lib/tutoring/presence";

const URL = "/api/academic/sessions/presence";

export default function PresenceReporter({ sessionId, enrollmentId }: { sessionId: string; enrollmentId: string }) {
  useEffect(() => {
    let visible = false;
    const send = (event: PresenceEvent, beacon = false): void => {
      const body = JSON.stringify({ sessionId, enrollmentId, event });
      if (beacon && navigator.sendBeacon) {
        navigator.sendBeacon(URL, new Blob([body], { type: "application/json" }));
        return;
      }
      void fetch(URL, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(
        () => undefined, // ponytail: a lost heartbeat only loses up to 30 s of active time; no retry queue
      );
    };
    const signal = (s: PresenceSignal): void => {
      const event = presenceEvent(s, visible);
      if (s === "hidden") visible = false;
      if (s === "visible") visible = true;
      if (event) send(event, s === "close");
    };

    visible = document.visibilityState === "visible";
    signal("open");
    const timer = window.setInterval(() => signal("tick"), HEARTBEAT_INTERVAL_MS);
    const onVisibility = (): void => signal(document.visibilityState === "visible" ? "visible" : "hidden");
    const onClose = (): void => signal("close");
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onClose);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onClose);
    };
  }, [sessionId, enrollmentId]);

  return null;
}
