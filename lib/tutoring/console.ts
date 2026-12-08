// @featuretrace:tutoring-console — How much each student needs the tutor right now, and who may run the console.
// Layer: domain
// Data flow: console page → studentState/sortByNeed → tiles; visits route → recordWork(TUTOR_VISIT) (centre-scoped)
// Related: app/dashboard/tutor/sessions/[id]/live/page.tsx
//          components/tutoring/TutorConsole.tsx
//          app/api/academic/sessions/[sessionId]/visits/route.ts
// Tests: tests/api/tutoring-console.test.ts, tests/api/tutor-live-console.test.ts
import type { PlanItemKind, PlanItemStatus, SessionMode, SessionStatus } from "@prisma/client";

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
  /** Omitted = LIVE. Before the start and after the end nobody is "Working" or "Idle": the tile says where the session is. */
  sessionStatus?: SessionStatus;
  /** WF-3a: the tutor ended the session for this student; nothing is asked of the tutor until the wrap-up. */
  endedAt?: Date | null;
}

export function studentState(s: StateInput, now: Date): { state: NeedState; reason: string } {
  if (s.endedAt) return { state: "done", reason: "Ended for this student" };
  if (s.openHelp && HELP_RANK[s.openHelp.priority] <= 1) return { state: "help", reason: "Asked for help" };
  const c = s.current;
  if (s.sessionStatus && s.sessionStatus !== "LIVE") {
    if (!c) return { state: "done", reason: "Plan finished" };
    return { state: "on_track", reason: s.sessionStatus === "SCHEDULED" ? "Session not started" : s.sessionStatus === "CANCELLED" ? "Session cancelled" : "Session ended, plan not finished" };
  }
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

// ── Where each student is (In room / Online split) ─────────────────────────────────────────

export type ConsoleLocation = "room" | "online" | "unknown";
export const LOCATION_LABEL: Record<ConsoleLocation, string> = { room: "In room", online: "Online", unknown: "Location unknown" };
const GROUP_TITLE: Record<ConsoleLocation, string> = { room: "In the room", online: "Online", unknown: "Location unknown" };

/**
 * The session's mode says where an in-room or online student is. In a hybrid session a student with an open
 * video-call join is online; anyone else is unknown — presence heartbeats only say the workspace is open, and
 * there is no seat check-in, so we never guess "in room".
 */
export function studentLocation(mode: SessionMode, inVideoCall: boolean): ConsoleLocation {
  if (mode === "PHYSICAL") return "room";
  if (mode === "ONLINE") return "online";
  return inVideoCall ? "online" : "unknown";
}

/** Minutes the student has been waiting in their state: help since the request, idle since last activity, stuck on the item. */
export function waitMinutes(
  s: { state: NeedState; helpCreatedAt: Date | null; lastActiveAt: Date | null; startedAt: Date | null },
  now: Date,
): number | null {
  if (s.state === "help" || (s.state === "stuck" && s.helpCreatedAt)) return minutesSince(s.helpCreatedAt, now);
  if (s.state === "idle") {
    const since = Math.max(s.lastActiveAt?.getTime() ?? -Infinity, s.startedAt?.getTime() ?? -Infinity);
    return Number.isFinite(since) ? minutesSince(new Date(since), now) : null;
  }
  if (s.state === "stuck") return minutesSince(s.startedAt, now);
  return null;
}

const NEEDS_YOU: ReadonlySet<NeedState> = new Set<NeedState>(["help", "idle", "stuck"]);

/** "Needs you now": help, idle and stuck students, most in need first, then longest wait (unknown waits last). */
export function needsYouNow<T extends { state: NeedState; waitMinutes: number | null }>(tiles: T[]): T[] {
  return tiles
    .filter((t) => NEEDS_YOU.has(t.state))
    .sort((a, b) => NEED_RANK[a.state] - NEED_RANK[b.state] || (b.waitMinutes ?? -1) - (a.waitMinutes ?? -1));
}

export interface RoomSummary {
  counts: Record<NeedState, number>;
  room: number;
  online: number;
  unknown: number;
  /** Mean wait of students with an open help request, whatever its priority (whole minutes); null when nobody has one. */
  avgWaitMinutes: number | null;
}

export function roomSummary(tiles: { state: NeedState; location: ConsoleLocation; waitMinutes: number | null; help?: object | null }[]): RoomSummary {
  const counts: Record<NeedState, number> = { help: 0, idle: 0, stuck: 0, on_track: 0, done: 0 };
  const where: Record<ConsoleLocation, number> = { room: 0, online: 0, unknown: 0 };
  const waits: number[] = [];
  for (const t of tiles) {
    counts[t.state] += 1;
    where[t.location] += 1;
    // A medium or low priority request shows as "Stuck · Asked for help": that student is waiting too.
    if ((t.state === "help" || t.help) && t.waitMinutes !== null) waits.push(t.waitMinutes);
  }
  const avgWaitMinutes = waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : null;
  return { counts, ...where, avgWaitMinutes };
}

/** The split view: In the room, Online, then Location unknown; empty groups are left out, tile order is kept. */
export function groupByLocation<T extends { location: ConsoleLocation }>(tiles: T[]): { location: ConsoleLocation; title: string; tiles: T[] }[] {
  return (["room", "online", "unknown"] as const)
    .map((location) => ({ location, title: GROUP_TITLE[location], tiles: tiles.filter((t) => t.location === location) }))
    .filter((g) => g.tiles.length > 0);
}

/**
 * WF-6: marked Absent, then active in the session afterwards (heartbeat, or a plan item started or finished).
 * The student has arrived, so the register and the catch-up made for the absence are out of date.
 */
export function arrivedAfterAbsent(
  register: { status: string; markedAt: Date | null } | null | undefined,
  lastActivityAt: Date | null,
): boolean {
  if (!register || register.status !== "ABSENT" || !register.markedAt || !lastActivityAt) return false;
  return lastActivityAt.getTime() > register.markedAt.getTime();
}
