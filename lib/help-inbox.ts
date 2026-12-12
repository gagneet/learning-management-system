// @featuretrace:help-inbox — The inbox query (scope, filters, sort) and response-time maths. Server-only (pulls in route-helpers).
// Layer: domain
// Data flow: ListParams → helpInboxWhere / helpInboxOrderBy → prisma.helpRequest (centre/tutor-scoped)
// Related: lib/list-params.ts, lib/help-requests.ts, components/help/HelpQueue.tsx
// Tests: tests/api/help-inbox.test.ts
import type { HelpRequestPriority, HelpRequestStatus, Prisma } from "@prisma/client";
import { zonedTimeToUtc } from "@/lib/academic/route-helpers";
import { escapeLike, type ListParams, type ListSpec } from "@/lib/list-params";
import { OPEN_HELP_STATUSES } from "@/lib/help-requests";

const STATUSES = ["PENDING", "ACKNOWLEDGED", "IN_PROGRESS", "RESOLVED", "CANCELLED"] as const satisfies readonly HelpRequestStatus[];
export const HELP_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const satisfies readonly HelpRequestPriority[];
export const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

type HelpSort = "created" | "priority";
type HelpFilter = "status" | "priority" | "from" | "to";
export type HelpListParams = ListParams<HelpSort, HelpFilter>;

/** Default view: open requests, waited longest first (D1). */
export const HELP_LIST_SPEC: ListSpec<HelpSort, HelpFilter> = {
  sorts: ["created", "priority"],
  defaultSort: "created",
  defaultDir: "asc",
  filters: {
    status: { allowed: ["open", "all", ...STATUSES], default: "open" },
    priority: { allowed: HELP_PRIORITIES },
    from: { allowed: DAY },
    to: { allowed: DAY },
  },
};

export const dayStart = (day: string, timeZone: string, plusDays = 0) => {
  const [y, m, d] = day.split("-").map(Number);
  return zonedTimeToUtc(y, m - 1, d + plusDays, 0, 0, timeZone);
};

/** Tutors see their own sessions' requests; everyone but SUPER_ADMIN is held to their centre. */
export function helpInboxWhere(
  viewer: { id: string; role: string; centerId: string | null },
  p: HelpListParams,
  timeZone: string,
): Prisma.HelpRequestWhereInput {
  const { status, priority, from, to } = p.filters;
  return {
    ...(viewer.role !== "SUPER_ADMIN" && { centreId: viewer.centerId ?? "" }),
    ...(viewer.role === "TEACHER" && { session: { tutorId: viewer.id } }),
    ...(status === "open" && { status: { in: [...OPEN_HELP_STATUSES] } }),
    ...(status !== "open" && status !== "all" && { status: status as HelpRequestStatus }),
    ...(priority && { priority: priority as HelpRequestPriority }),
    ...((from || to) && {
      createdAt: { ...(from && { gte: dayStart(from, timeZone) }), ...(to && { lt: dayStart(to, timeZone, 1) }) },
    }),
    ...(p.q && {
      OR: [
        { student: { name: { contains: escapeLike(p.q), mode: "insensitive" } } },
        { message: { contains: escapeLike(p.q), mode: "insensitive" } },
      ],
    }),
  };
}

export function helpInboxOrderBy(p: HelpListParams): Prisma.HelpRequestOrderByWithRelationInput[] {
  return p.sort === "priority" ? [{ priority: p.dir }, { createdAt: "asc" }] : [{ createdAt: p.dir }];
}

/** "under a minute", "12 min", "1 h 5 min", "1 d 2 h". */
export function formatDuration(ms: number): string {
  const min = Math.floor(ms / 60_000);
  if (min < 1) return "under a minute";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
  return h % 24 ? `${Math.floor(h / 24)} d ${h % 24} h` : `${Math.floor(h / 24)} d`;
}

/** "Acknowledged in 10 min · Resolved in 1 h", with — for a step not reached (the leaders' queue rows). */
export function responseTimes(r: { createdAt: Date; acknowledgedAt: Date | null; resolvedAt: Date | null }): string {
  const after = (d: Date | null) => (d ? `in ${formatDuration(d.getTime() - r.createdAt.getTime())}` : "—");
  return `Acknowledged ${after(r.acknowledgedAt)} · Resolved ${after(r.resolvedAt)}`;
}

export function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
