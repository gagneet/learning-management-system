// @featuretrace:list-toolkit — URL specs for the record lists (allowed sorts, filters, defaults).
// Layer: domain
// Related: lib/list-params.ts, app/dashboard/tutor/{students,history,sessions,catchups}/page.tsx, app/admin/users/page.tsx,
//          components/tickets/TicketListPage.tsx
// Tests: tests/api/list-params.test.ts, tests/api/list-rollout.test.ts
// @featuretrace:centre-time — dayRange: From/To filters as the centre's midnight-to-midnight (transactions, audit log).
import { invoiceStatusWhere } from "@/lib/finance/display";
import type { Prisma } from "@prisma/client";
import { ApprovalStatus, ApprovalType, CourseStatus, ExerciseType, InvoiceStatus, PaymentMethod, RefundStatus, Role } from "@prisma/client";
import { DAY, dayStart } from "@/lib/help-inbox";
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

// OPS-12: `centreId` is a super admin's centre filter; the page resolves it with centreScope (anyone else's is ignored).
export const TICKETS_SPEC: ListSpec<"priority" | "subject" | "sla" | "created", "status" | "priority" | "type" | "centreId"> = {
  sorts: ["priority", "subject", "sla", "created"], defaultSort: "priority", defaultDir: "desc",
  filters: {
    centreId: { allowed: ID },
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

/**
 * This tutor's sessions only. Overdue = not completed and (marked OVERDUE by the nightly job, or due before `todayStart`:
 * midnight today in the centre's zone, so a package is not overdue during its due day).
 */
export function tutorCatchupsWhere(tutorId: string, p: ListParams<"due" | "student", "status">, todayStart: Date): Prisma.CatchUpPackageWhereInput {
  const status = p.filters.status;
  return {
    session: { tutorId },
    ...(status === "COMPLETED" && { status: "COMPLETED" }),
    ...((status === "open" || status === "overdue") && { status: { not: "COMPLETED" } }),
    ...(status === "overdue" && { OR: [{ status: "OVERDUE" }, { dueDate: { lt: todayStart } }] }),
    ...(p.q && { AND: [{ OR: [{ student: { name: like(p.q) } }, { session: { title: like(p.q) } }] }] }),
  };
}

// AUD-ui-1: homework the tutor set. open = not handed in; SUBMITTED = to mark; marked = GRADED or RETURNED.
export const TUTOR_HOMEWORK_SPEC: ListSpec<"due" | "student", "status"> = {
  sorts: ["due", "student"], defaultSort: "due", defaultDir: "asc",
  filters: { status: { allowed: ["open", "SUBMITTED", "marked"] } },
};

export function tutorHomeworkWhere(tutorId: string, centreId: string, p: ListParams<"due" | "student", "status">): Prisma.HomeworkAssignmentWhereInput {
  const status = p.filters.status;
  return {
    assignedById: tutorId,
    centreId,
    ...(status === "open" && { status: { in: ["NOT_STARTED", "IN_PROGRESS"] } }),
    ...(status === "SUBMITTED" && { status: "SUBMITTED" }),
    ...(status === "marked" && { status: { in: ["GRADED", "RETURNED"] } }),
    ...(p.q && { OR: [{ student: { name: like(p.q) } }, { exercise: { title: like(p.q) } }] }),
  };
}

type TxSort = "date" | "amount";
type TxFilter = "view" | "method" | "status" | "from" | "to" | "centreId";
export const TRANSACTIONS_SPEC: ListSpec<TxSort, TxFilter> = {
  sorts: ["date", "amount"], defaultSort: "date", defaultDir: "desc",
  filters: {
    view: { allowed: ["refunds", "payments"] },
    method: { allowed: Object.values(PaymentMethod) },
    status: { allowed: Object.values(RefundStatus) },
    from: { allowed: DAY },
    to: { allowed: DAY },
    centreId: { allowed: ID },
  },
};
type TxParams = ListParams<TxSort, TxFilter>;

/**
 * Centre-local [from, to] day range (YYYY-MM-DD), inclusive of both days: from the centre's midnight on `from` to its
 * midnight after `to`, never UTC midnight. A missing or malformed day leaves that end open; neither → undefined.
 */
export function dayRange(from: string | undefined, to: string | undefined, tz: string): { gte?: Date; lt?: Date } | undefined {
  const f = from && DAY.test(from) ? from : undefined;
  const t = to && DAY.test(to) ? to : undefined;
  return f || t ? { ...(f && { gte: dayStart(f, tz) }), ...(t && { lt: dayStart(t, tz, 1) }) } : undefined;
}
const studentOf = (q: string) => ({ studentAccount: { student: { name: like(q) } } });

/** `centreId` undefined = every centre (a super admin, OPS-12). */
export function paymentsWhere(centreId: string | undefined, p: TxParams, tz: string): Prisma.PaymentWhereInput {
  const range = dayRange(p.filters.from, p.filters.to, tz);
  return {
    centreId,
    ...(p.filters.method && { method: p.filters.method as PaymentMethod }),
    ...(range && { paymentDate: range }),
    ...(p.q && { OR: [{ invoice: { invoiceNumber: like(p.q) } }, { invoice: studentOf(p.q) }, { reference: like(p.q) }] }),
  };
}

export function refundsWhere(centreId: string | undefined, p: TxParams, tz: string): Prisma.RefundWhereInput {
  const range = dayRange(p.filters.from, p.filters.to, tz);
  return {
    centreId,
    ...(p.filters.status && { status: p.filters.status as RefundStatus }),
    ...(range && { createdAt: range }),
    ...(p.q && {
      OR: [{ refundNumber: like(p.q) }, { reason: like(p.q) }, { payment: { invoice: { invoiceNumber: like(p.q) } } }, { payment: { invoice: studentOf(p.q) } }],
    }),
  };
}

export const APPROVALS_SPEC: ListSpec<"created", "status" | "type"> = {
  sorts: ["created"], defaultSort: "created", defaultDir: "desc",
  filters: { status: { allowed: Object.values(ApprovalStatus), default: "PENDING" }, type: { allowed: Object.values(ApprovalType) } },
};

/** `centreId` undefined = every centre (a super admin, R2-12: their Home lists decisions across centres). */
export function approvalsWhere(centreId: string | undefined, p: ListParams<"created", "status" | "type">): Prisma.ApprovalRequestWhereInput {
  return {
    centreId,
    status: (p.filters.status ?? "PENDING") as ApprovalStatus,
    ...(p.filters.type && { type: p.filters.type as ApprovalType }),
    ...(p.q && { OR: [{ requestedByName: like(p.q) }, { resourceId: like(p.q) }, { approvedByName: like(p.q) }] }),
  };
}

export const INVOICES_SPEC: ListSpec<"created" | "due" | "balance", "status" | "centreId"> = {
  sorts: ["created", "due", "balance"], defaultSort: "created", defaultDir: "desc",
  filters: { status: { allowed: Object.values(InvoiceStatus) }, centreId: { allowed: ID } },
};

/** `centreId` undefined = every centre (a super admin, OPS-12). */
export function invoicesWhere(centreId: string | undefined, p: ListParams<"created" | "due" | "balance", "status" | "centreId">, todayStart: Date): Prisma.InvoiceWhereInput {
  return {
    centreId,
    ...(p.filters.status && invoiceStatusWhere(p.filters.status, todayStart)),
    ...(p.q && { OR: [{ invoiceNumber: like(p.q) }, studentOf(p.q)] }),
  };
}

type Viewer = { role: string; centerId: string };

export const ADMIN_COURSES_SPEC: ListSpec<"created" | "title", "status"> = {
  sorts: ["created", "title"], defaultSort: "created", defaultDir: "desc",
  filters: { status: { allowed: Object.values(CourseStatus) } },
};

export function adminCoursesWhere(viewer: Viewer, p: ListParams<"created" | "title", "status">): Prisma.CourseWhereInput {
  return {
    ...(viewer.role !== "SUPER_ADMIN" && { centerId: viewer.centerId }),
    ...(p.filters.status && { status: p.filters.status as CourseStatus }),
    ...(p.q && { title: like(p.q) }),
  };
}

export const ADMIN_CLASSES_SPEC: ListSpec<"name" | "created", never> = {
  sorts: ["name", "created"], defaultSort: "name", defaultDir: "asc", filters: {},
};

/** Active classes only (archived ones are soft-deleted). */
export function adminClassesWhere(viewer: Viewer, p: ListParams<"name" | "created", never>): Prisma.ClassCohortWhereInput {
  return {
    isActive: true,
    ...(viewer.role !== "SUPER_ADMIN" && { centreId: viewer.centerId }),
    ...(p.q && { OR: [{ name: like(p.q) }, { teacher: { name: like(p.q) } }] }),
  };
}

export const LOGIN_LOGS_SPEC: ListSpec<"created", "result"> = {
  sorts: ["created"], defaultSort: "created", defaultDir: "desc",
  filters: { result: { allowed: ["success", "failed"] } },
};

export function loginLogsWhere(viewer: Viewer, p: ListParams<"created", "result">): Prisma.AdminLoginLogWhereInput {
  return {
    ...(viewer.role !== "SUPER_ADMIN" && { centreId: viewer.centerId }),
    ...(p.filters.result && { success: p.filters.result === "success" }),
    ...(p.q && { OR: [{ email: like(p.q) }, { userName: like(p.q) }, { ipAddress: like(p.q) }] }),
  };
}

// @featuretrace:marketing-site — WEB-3: the super admin's enquiries list (global: enquiries have no centre).
export const ENQUIRIES_SPEC: ListSpec<"created", "status"> = {
  sorts: ["created"], defaultSort: "created", defaultDir: "desc",
  filters: { status: { allowed: ["NEW", "CONTACTED", "CLOSED"] } },
};

export function enquiriesWhere(p: ListParams<"created", "status">): Prisma.EnquiryWhereInput {
  return {
    ...(p.filters.status && { status: p.filters.status as Prisma.EnquiryWhereInput["status"] }),
    ...(p.q && { OR: [{ name: like(p.q) }, { email: like(p.q) }, { location: like(p.q) }] }),
  };
}

export const CONTENT_SPEC: ListSpec<"title", "view" | "course" | "type"> = {
  sorts: ["title"], defaultSort: "title", defaultDir: "asc",
  filters: { view: { allowed: ["courses", "exercises"] }, course: { allowed: ID }, type: { allowed: Object.values(ExerciseType) } },
};
type ContentParams = ListParams<"title", "view" | "course" | "type">;

export function contentCoursesWhere(centreId: string, p: ContentParams): Prisma.CourseWhereInput {
  return { centerId: centreId, ...(p.q && { title: like(p.q) }) };
}

/** Course (add-on) exercises in this centre; level-lesson exercises live in the curriculum screens. */
export function contentExercisesWhere(centreId: string, p: ContentParams): Prisma.ExerciseWhereInput {
  return {
    lesson: { module: { course: { centerId: centreId, ...(p.filters.course && { id: p.filters.course }) } } },
    ...(p.filters.type && { exerciseType: p.filters.type as ExerciseType }),
    ...(p.q && { title: like(p.q) }),
  };
}

// AUD-ui-3: the prize catalogue. Shelf: on it (default), archived, or all.
export const AWARDS_SPEC: ListSpec<"cost" | "name", "shelf"> = {
  sorts: ["cost", "name"], defaultSort: "cost", defaultDir: "asc",
  filters: { shelf: { allowed: ["archived", "all"] } },
};

export function awardsWhere(scope: Prisma.AwardWhereInput, p: ListParams<"cost" | "name", "shelf">): Prisma.AwardWhereInput {
  return {
    ...scope,
    ...(p.filters.shelf !== "all" && { isActive: p.filters.shelf !== "archived" }),
    ...(p.q && { name: like(p.q) }),
  };
}
