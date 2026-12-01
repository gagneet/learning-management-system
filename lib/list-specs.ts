// @featuretrace:list-toolkit — URL specs for the record lists (allowed sorts, filters, defaults).
// Layer: domain
// Related: lib/list-params.ts, app/dashboard/tutor/{students,history,sessions,catchups}/page.tsx, app/admin/users/page.tsx,
//          components/tickets/TicketListPage.tsx
// Tests: tests/api/list-params.test.ts, tests/api/list-rollout.test.ts
import type { Prisma } from "@prisma/client";
import { Role } from "@prisma/client";
import { escapeLike, type ListParams, type ListSpec } from "@/lib/list-params";
import { TICKET_PRIORITIES, TICKET_STATUSES, TICKET_TYPES } from "@/components/tickets/ticketUi";

const ID = /^[\w-]{1,40}$/;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export const TUTOR_STUDENTS_SPEC: ListSpec<"name" | "joined", "course"> = {
  sorts: ["name", "joined"], defaultSort: "name", defaultDir: "asc",
  filters: { course: { allowed: ID } },
};

export const TUTOR_HISTORY_SPEC: ListSpec<"date" | "title", "month"> = {
  sorts: ["date", "title"], defaultSort: "date", defaultDir: "desc",
  filters: { month: { allowed: MONTH } },
};

export const TUTOR_PAST_SESSIONS_SPEC: ListSpec<"date" | "title", "mode"> = {
  sorts: ["date", "title"], defaultSort: "date", defaultDir: "desc",
  filters: { mode: { allowed: ["ONLINE", "PHYSICAL", "HYBRID"] } },
};

export const TICKETS_SPEC: ListSpec<"priority" | "subject" | "sla" | "created", "status" | "priority" | "type"> = {
  sorts: ["priority", "subject", "sla", "created"], defaultSort: "priority", defaultDir: "desc",
  filters: {
    status: { allowed: TICKET_STATUSES },
    priority: { allowed: TICKET_PRIORITIES },
    type: { allowed: TICKET_TYPES },
  },
};

const like = (q: string) => ({ contains: escapeLike(q), mode: "insensitive" as const });

export const ADMIN_USERS_SPEC: ListSpec<"name" | "joined" | "role", "role"> = {
  sorts: ["name", "joined", "role"], defaultSort: "joined", defaultDir: "desc",
  filters: { role: { allowed: Object.values(Role) } },
};

/** Centre-scoped unless SUPER_ADMIN; nothing in the URL can widen the scope. */
export function adminUsersWhere(viewer: { role: string; centerId: string }, p: ListParams<"name" | "joined" | "role", "role">): Prisma.UserWhereInput {
  return {
    ...(viewer.role !== "SUPER_ADMIN" && { centerId: viewer.centerId }),
    ...(p.filters.role && { role: p.filters.role as Role }),
    ...(p.q && { OR: [{ name: like(p.q) }, { email: like(p.q) }] }),
  };
}

export const TUTOR_CATCHUPS_SPEC: ListSpec<"due" | "student", "status"> = {
  sorts: ["due", "student"], defaultSort: "due", defaultDir: "asc",
  filters: { status: { allowed: ["open", "overdue", "COMPLETED"] } },
};

/** This tutor's sessions only. Overdue = not completed and (marked OVERDUE by the nightly job, or already past due). */
export function tutorCatchupsWhere(tutorId: string, p: ListParams<"due" | "student", "status">, now: Date): Prisma.CatchUpPackageWhereInput {
  const status = p.filters.status;
  return {
    session: { tutorId },
    ...(status === "COMPLETED" && { status: "COMPLETED" }),
    ...((status === "open" || status === "overdue") && { status: { not: "COMPLETED" } }),
    ...(status === "overdue" && { OR: [{ status: "OVERDUE" }, { dueDate: { lt: now } }] }),
    ...(p.q && { AND: [{ OR: [{ student: { name: like(p.q) } }, { session: { title: like(p.q) } }] }] }),
  };
}
