// @featuretrace:help-request — One source for help-request states: allowed transitions, who may take which step, timeline.
// Layer: domain
// Data flow: HelpRequest row + AuditEvent rows → helpActions / helpTimeline → detail page, console, PATCH route (centre-scoped)
// Related: app/api/academic/help-requests/[id]/route.ts, components/help/HelpRequestDetailPage.tsx,
//          components/help/HelpRequestActions.tsx, components/tutoring/TutorConsole.tsx
// Tests: tests/api/help-requests.test.ts
import type { HelpRequestStatus, Prisma } from "@prisma/client";
import type { StudentTier } from "@/lib/student-band";
import { formatInZone } from "@/lib/academic/timezone";

export const OPEN_HELP_STATUSES = ["PENDING", "ACKNOWLEDGED", "IN_PROGRESS"] as const satisfies readonly HelpRequestStatus[];

/** R2-9: the 409 a student gets when they already have a request open in this session; the page words it by band. */
export const HELP_ALREADY_OPEN = "HELP_ALREADY_OPEN";

/** What the help button says while a request is open: short and calm for ages 5–8. */
export const helpOpenText = (tier: StudentTier): string =>
  tier === "tier1" ? "Your tutor knows. They are coming." : "Your tutor already knows you need help. They will come as soon as they can.";

/** Terminal states (RESOLVED, CANCELLED) cannot be reopened. */
export const ALLOWED_TRANSITIONS: Record<HelpRequestStatus, readonly HelpRequestStatus[]> = {
  PENDING: ["ACKNOWLEDGED", "IN_PROGRESS", "RESOLVED", "CANCELLED"],
  ACKNOWLEDGED: ["IN_PROGRESS", "RESOLVED", "CANCELLED"],
  IN_PROGRESS: ["RESOLVED", "CANCELLED"],
  RESOLVED: [],
  CANCELLED: [],
};

/** Roles that can move a request along and reply (within their centre). */
export const HELP_STAFF_ROLES: readonly string[] = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "TEACHER"];

export const MAX_HELP_REPLY = 2000;

/** Button wording for each step. */
export const HELP_ACTION_LABEL: Record<HelpRequestStatus, string> = {
  PENDING: "Waiting",
  ACKNOWLEDGED: "On my way",
  IN_PROGRESS: "Helping now",
  RESOLVED: "Helped",
  CANCELLED: "Cancel request",
};

/** Status as people say it. */
export const HELP_STATUS_LABEL: Record<HelpRequestStatus, string> = {
  PENDING: "Waiting",
  ACKNOWLEDGED: "Tutor on the way",
  IN_PROGRESS: "Being helped",
  RESOLVED: "Helped",
  CANCELLED: "Cancelled",
};

/** The steps this viewer can take next: staff move it forward, the student can only cancel. */
export function helpActions(status: HelpRequestStatus, role: string): HelpRequestStatus[] {
  const next = ALLOWED_TRANSITIONS[status];
  if (HELP_STAFF_ROLES.includes(role)) return next.filter((s) => s !== "CANCELLED");
  if (role === "STUDENT") return next.filter((s) => s === "CANCELLED");
  return [];
}

export interface HelpTimelineStep {
  status: HelpRequestStatus;
  at: Date | null;
  by: string | null;
}

/**
 * PENDING → ACKNOWLEDGED → IN_PROGRESS → RESOLVED (or CANCELLED). Who and when come from the audit trail
 * (each PATCH writes one AuditEvent); the row's own timestamps fill in when there is no audit row.
 */
export function helpTimeline(
  req: { status: HelpRequestStatus; createdAt: Date; acknowledgedAt: Date | null; resolvedAt: Date | null; student: { name: string } },
  events: { userName: string; createdAt: Date; afterState: Prisma.JsonValue }[],
): HelpTimelineStep[] {
  const reached = (s: HelpRequestStatus) =>
    events.find((e) => typeof e.afterState === "object" && e.afterState !== null && !Array.isArray(e.afterState) && e.afterState.status === s);
  const fallback: Partial<Record<HelpRequestStatus, Date | null>> = { ACKNOWLEDGED: req.acknowledgedAt, RESOLVED: req.resolvedAt };
  const end: HelpRequestStatus = req.status === "CANCELLED" ? "CANCELLED" : "RESOLVED";
  return [
    { status: "PENDING", at: req.createdAt, by: req.student.name },
    ...(["ACKNOWLEDGED", "IN_PROGRESS", end] as const).map((status) => {
      const e = reached(status);
      return { status, at: e?.createdAt ?? fallback[status] ?? null, by: e?.userName ?? null };
    }),
  ];
}

/** NOT-10: shown on the help list when an old notification's request no longer exists. */
export const HELP_GONE = "This help request no longer exists. It may have been completed or removed.";

/**
 * NOT-10: the banner on a request someone has already dealt with (Helped or Cancelled), from the timeline's last step;
 * null while it is open. Time in the centre's zone.
 */
export function helpDealtWith(status: HelpRequestStatus, steps: HelpTimelineStep[], timeZone: string): string | null {
  if (status !== "RESOLVED" && status !== "CANCELLED") return null;
  const end = steps[steps.length - 1];
  const by = end?.by ? ` by ${end.by}` : "";
  const at = end?.at ? ` at ${formatInZone(end.at, timeZone, "dateTime")}` : "";
  return `Already dealt with: ${status === "RESOLVED" ? "resolved" : "cancelled"}${by}${at}.`;
}
