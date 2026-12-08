// @featuretrace:tutoring-console — How much each student needs the tutor right now, and who may run the console.
// Layer: domain
// Data flow: console page → studentState/sortByNeed/hasArrived/suggestPresent → tiles; presence → POST sessions/[sessionId]/attendance; visits route → recordWork(TUTOR_VISIT) (centre-scoped)
// Related: app/dashboard/tutor/sessions/[id]/live/page.tsx
//          components/tutoring/TutorConsole.tsx
//          app/api/academic/sessions/[sessionId]/visits/route.ts
// Tests: tests/api/tutoring-console.test.ts, tests/api/tutor-live-console.test.ts
import type { AttendanceLocation, PlanItemKind, PlanItemStatus, SessionMode, SessionStatus } from "@prisma/client";

/** No heartbeat for this long during computer work = the student has left the device. */
export const IDLE_AFTER_MS = 2 * 60_000;
/** A student's own item not started this long after its planned start = idle. */
export const LATE_START_MS = 3 * 60_000;
/** An item running this much longer than planned = stuck. */
export const STUCK_FACTOR = 1.5;

/** WF-8: `waiting` = a tutor-led item past its planned start; `away` = in a live session, not arrived yet (WF-6). */
export type NeedState = "help" | "idle" | "stuck" | "waiting" | "on_track" | "away" | "done";
export const NEED_RANK: Record<NeedState, number> = { help: 0, idle: 1, stuck: 2, waiting: 3, on_track: 4, away: 5, done: 6 };
export const NEED_LABEL: Record<NeedState, string> = {
  help: "Needs help",
  idle: "Idle",
  stuck: "Stuck",
  waiting: "Waiting for you",
  on_track: "On track",
  away: "Not here yet",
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
  /** WF-6: false = no activity, no Present/Late mark and no video join yet (hasArrived). Omitted = arrived. */
  arrived?: boolean;
}

export function studentState(s: StateInput, now: Date): { state: NeedState; reason: string } {
  if (s.endedAt) return { state: "done", reason: "Ended for this student" };
  if (s.openHelp && HELP_RANK[s.openHelp.priority] <= 1) return { state: "help", reason: "Asked for help" };
  const c = s.current;
  if (s.sessionStatus && s.sessionStatus !== "LIVE") {
    if (!c) return { state: "done", reason: "Plan finished" };
    return { state: "on_track", reason: s.sessionStatus === "SCHEDULED" ? "Session not started" : s.sessionStatus === "CANCELLED" ? "Session cancelled" : "Session ended, plan not finished" };
  }
  // An open help request (any priority) means they are here: it stays visible as help or stuck.
  if (s.arrived === false && !s.openHelp) return { state: "away", reason: "Not here yet" };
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
  if (c.kind === "TUTOR_LED") {
    // WF-8: in progress = the tutor is with them; still to do past its start = waiting on the tutor.
    if (c.status === "IN_PROGRESS") return { state: "on_track", reason: "With you" };
    return t > due ? { state: "waiting", reason: "Waiting for you" } : { state: "on_track", reason: "With you next" };
  }
  return { state: "on_track", reason: "Working" };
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
 * The session's mode says where an in-room or online student is. In a hybrid session the register's place (WF-6:
 * one-tap presence) wins, then an open video-call join means online; anyone else is unknown — presence heartbeats
 * only say the workspace is open, so we never guess "in room".
 */
export function studentLocation(mode: SessionMode, inVideoCall: boolean, marked?: AttendanceLocation | null): ConsoleLocation {
  if (mode === "PHYSICAL") return "room";
  if (mode === "ONLINE") return "online";
  if (marked) return marked === "IN_ROOM" ? "room" : "online";
  return inVideoCall ? "online" : "unknown";
}

/**
 * Minutes the student has been waiting in their state: help since the request, idle since last activity, stuck on the
 * item, waiting for the tutor since the item's planned start (`dueAt`).
 */
export function waitMinutes(
  s: { state: NeedState; helpCreatedAt: Date | null; lastActiveAt: Date | null; startedAt: Date | null; dueAt?: Date | null },
  now: Date,
): number | null {
  if (s.state === "waiting") return minutesSince(s.dueAt ?? null, now);
  if (s.state === "help" || (s.state === "stuck" && s.helpCreatedAt)) return minutesSince(s.helpCreatedAt, now);
  if (s.state === "idle") {
    const since = Math.max(s.lastActiveAt?.getTime() ?? -Infinity, s.startedAt?.getTime() ?? -Infinity);
    return Number.isFinite(since) ? minutesSince(new Date(since), now) : null;
  }
  if (s.state === "stuck") return minutesSince(s.startedAt, now);
  return null;
}

const NEEDS_YOU: ReadonlySet<NeedState> = new Set<NeedState>(["help", "idle", "stuck", "waiting"]);

/** "Needs you now": help, idle, stuck and waiting-for-you students, most in need first, then longest wait (unknown waits last). */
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
  const counts: Record<NeedState, number> = { help: 0, idle: 0, stuck: 0, waiting: 0, on_track: 0, away: 0, done: 0 };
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

// ── WF-6: the register on the console ──────────────────────────────────────────────────────

/** One-tap presence: where the student is, or not here. */
export type Presence = "room" | "online" | "absent";
export const PRESENCE_LABEL: Record<Presence, string> = { room: "In room", online: "Online", absent: "Not here" };

/** The choices a session's mode allows: an in-room session has no Online, an online one no In room. */
export function presenceChoices(mode: SessionMode): Presence[] {
  if (mode === "PHYSICAL") return ["room", "absent"];
  if (mode === "ONLINE") return ["online", "absent"];
  return ["room", "online", "absent"];
}

/** What one tap writes to the register: Present with the place, or Absent. Late stays on the register page and the arrival prompt. */
export function presenceRecord(p: Presence): { status: "PRESENT" | "ABSENT"; location: AttendanceLocation | null } {
  if (p === "absent") return { status: "ABSENT", location: null };
  return { status: "PRESENT", location: p === "room" ? "IN_ROOM" : "ONLINE" };
}

/** The register read back as a presence choice; null = not marked, excused, or a hybrid Present with no place. */
export function currentPresence(register: { status: string; location: AttendanceLocation | null } | null | undefined, mode: SessionMode): Presence | null {
  if (!register) return null;
  if (register.status === "ABSENT") return "absent";
  if (register.status !== "PRESENT" && register.status !== "LATE") return null;
  if (register.location) return register.location === "IN_ROOM" ? "room" : "online";
  return mode === "PHYSICAL" ? "room" : mode === "ONLINE" ? "online" : null;
}

const HERE: ReadonlySet<string> = new Set(["PRESENT", "LATE"]);

/** The student is in the session: marked Present or Late, any sign of them in it, or an open video join. */
export function hasArrived(register: { status: string } | null | undefined, lastActivityAt: Date | null, inVideoCall: boolean): boolean {
  return HERE.has(register?.status ?? "") || lastActivityAt !== null || inVideoCall;
}

/** Active in this session but not on the register yet: suggest Present. A mark (even Excused or Absent) is never second-guessed here. */
export function suggestPresent(register: { status: string } | null | undefined, lastActivityAt: Date | null): boolean {
  return (!register || register.status === "PENDING") && lastActivityAt !== null;
}
