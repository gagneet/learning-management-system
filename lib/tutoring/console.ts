// @featuretrace:tutoring-console — How much each student needs the tutor right now, and who may run the console.
// Layer: domain
// Data flow: console page → studentState/sortByNeed → tiles; visits route → recordWork(TUTOR_VISIT) (centre-scoped)
// Related: app/dashboard/tutor/sessions/[id]/live/page.tsx
//          components/tutoring/TutorConsole.tsx
//          app/api/academic/sessions/[sessionId]/visits/route.ts
// Tests: tests/api/tutoring-console.test.ts
import type { PlanItemKind, PlanItemStatus } from "@prisma/client";

/** No heartbeat for this long during computer work = the student has left the device. */
export const IDLE_AFTER_MS = 2 * 60_000;
/** A student's own item not started this long after its planned start = idle. */
export const LATE_START_MS = 3 * 60_000;
/** An item running this much longer than planned = stuck. */
export const STUCK_FACTOR = 1.5;

export type NeedState = "help" | "idle" | "stuck" | "on_track" | "done";
export const NEED_RANK: Record<NeedState, number> = { help: 0, idle: 1, stuck: 2, on_track: 3, done: 4 };
export const NEED_LABEL: Record<NeedState, string> = {
  help: "Needs help",
  idle: "Idle",
  stuck: "Stuck",
  on_track: "On track",
  done: "Done",
};
const HELP_RANK: Record<string, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

export interface StateInput {
  sessionStart: Date;
  current: {
    kind: PlanItemKind;
    status: PlanItemStatus;
    startMinute: number;
    plannedMinutes: number;
    startedAt: Date | null;
  } | null;
  lastActiveAt: Date | null;
  openHelp: { priority: string } | null;
}

export function studentState(s: StateInput, now: Date): { state: NeedState; reason: string } {
  if (s.openHelp && HELP_RANK[s.openHelp.priority] <= 1) return { state: "help", reason: "Asked for help" };
  const c = s.current;
  if (!c) return s.openHelp ? { state: "stuck", reason: "Asked for help" } : { state: "done", reason: "Plan finished" };

  const t = now.getTime();
  if (c.kind === "COMPUTER" && c.status === "IN_PROGRESS") {
    // Grace period counts from the later of the last heartbeat and the item's start, so an item
    // that has just started (no heartbeat yet, or only one from earlier work) isn't flagged.
    const since = Math.max(s.lastActiveAt?.getTime() ?? -Infinity, c.startedAt?.getTime() ?? -Infinity);
    if (t - since > IDLE_AFTER_MS) return { state: "idle", reason: "Not active on the computer" };
  }
  const due = s.sessionStart.getTime() + c.startMinute * 60_000;
  if (c.kind !== "TUTOR_LED" && c.status === "TODO" && t - due > LATE_START_MS) {
    return { state: "idle", reason: "Hasn't started" };
  }
  if (c.status === "IN_PROGRESS" && c.startedAt && t - c.startedAt.getTime() > c.plannedMinutes * 60_000 * STUCK_FACTOR) {
    return { state: "stuck", reason: "Taking much longer than planned" };
  }
  if (s.openHelp) return { state: "stuck", reason: "Asked for help" };
  return { state: "on_track", reason: c.kind === "TUTOR_LED" ? "Waiting for you" : "Working" };
}

/** Most in need first; URGENT help before HIGH; then whoever the tutor has not visited for longest (never first). */
export function sortByNeed<T extends { state: NeedState; lastVisitAt: Date | null; helpPriority: string | null }>(tiles: T[]): T[] {
  const visit = (d: Date | null): number => (d ? d.getTime() : -Infinity);
  return [...tiles].sort(
    (a, b) =>
      NEED_RANK[a.state] - NEED_RANK[b.state] ||
      (HELP_RANK[a.helpPriority ?? ""] ?? 9) - (HELP_RANK[b.helpPriority ?? ""] ?? 9) ||
      visit(a.lastVisitAt) - visit(b.lastVisitAt),
  );
}

export function minutesSince(d: Date | null, now: Date): number | null {
  return d ? Math.floor((now.getTime() - d.getTime()) / 60_000) : null;
}

const CENTRE_LEADS = new Set(["CENTER_ADMIN", "CENTER_SUPERVISOR"]);

/** The session's own tutor, centre leaders of that centre, or SUPER_ADMIN. */
export function canRunConsole(
  user: { id: string; role: string; centerId?: string | null },
  session: { tutorId: string; centreId: string },
): boolean {
  if (user.role === "SUPER_ADMIN") return true;
  if (user.role === "TEACHER") return session.tutorId === user.id;
  return CENTRE_LEADS.has(user.role) && user.centerId === session.centreId;
}
