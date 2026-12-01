// @featuretrace:list-toolkit — URL specs for the record lists (allowed sorts, filters, defaults).
// Layer: domain
// Related: lib/list-params.ts, app/dashboard/tutor/{students,history,sessions}/page.tsx, components/tickets/TicketListPage.tsx
// Tests: tests/api/list-params.test.ts
import type { ListSpec } from "@/lib/list-params";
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
