import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma, Role, TicketPriority, TicketStatus, TicketType } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { escapeLike, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { TICKETS_SPEC } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";
import TicketCreateForm from "./TicketCreateForm";
import {
  PRIORITY_BADGE, STATUS_BADGE, TICKET_PRIORITIES, TICKET_STATUSES, TICKET_TYPES,
  badge, card, isTicketOverdue, label,
} from "./ticketUi";

// Default (priority) keeps the old triage order: most urgent, then soonest SLA, then newest.
const ORDER = {
  priority: (d: Prisma.SortOrder) => [{ priority: d }, { slaDueAt: "asc" }, { createdAt: "desc" }],
  subject: (d: Prisma.SortOrder) => [{ subject: d }],
  sla: (d: Prisma.SortOrder) => [{ slaDueAt: d }],
  created: (d: Prisma.SortOrder) => [{ createdAt: d }],
} satisfies Record<string, (d: Prisma.SortOrder) => Prisma.TicketOrderByWithRelationInput[]>;

/**
 * Ticket list shared by the supervisor, tutor and parent dashboards.
 * Scoping mirrors GET /api/tickets: own centre; VIEW_OWN users only see
 * tickets they created or are assigned to.
 */
export default async function TicketListPage({
  basePath,
  allowedRoles,
  searchParams,
}: {
  basePath: string;
  allowedRoles: Role[];
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!allowedRoles.includes(user.role as Role)) redirect("/dashboard");

  const canViewAll = hasPermission(session, Permissions.TICKET_VIEW_ALL);
  const canCreate = hasPermission(session, Permissions.TICKET_CREATE);
  const p = parseListParams(searchParams, TICKETS_SPEC);
  const { current, filtered, stateKey } = listState(p, TICKETS_SPEC);
  // Values are already whitelisted against the enums by TICKETS_SPEC.
  const status = p.filters.status as TicketStatus | undefined;
  const priority = p.filters.priority as TicketPriority | undefined;
  const type = p.filters.type as TicketType | undefined;

  const where: Prisma.TicketWhereInput = {
    centreId: user.centerId,
    ...(status && { status }),
    ...(priority && { priority }),
    ...(type && { type }),
    AND: [
      ...(!canViewAll ? [{ OR: [{ createdById: user.id }, { assignedToId: user.id }] }] : []),
      ...(p.q ? [{ OR: [
        { subject: { contains: escapeLike(p.q), mode: "insensitive" as const } },
        { ticketNumber: { contains: escapeLike(p.q), mode: "insensitive" as const } },
      ] }] : []),
    ],
  };

  const [total, tickets] = await Promise.all([prisma.ticket.count({ where }), prisma.ticket.findMany({
    where,
    include: {
      createdBy: { select: { name: true } },
      assignedTo: { select: { name: true } },
      _count: { select: { comments: canViewAll ? true : { where: { isInternal: false } } } },
    },
    orderBy: ORDER[p.sort](p.dir),
    skip: p.skip,
    take: p.take,
  })]);
  const now = new Date();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <main className="container mx-auto px-4 py-8 flex-1 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Support Tickets</h1>
          <p className="text-gray-600 dark:text-gray-400">
            {canViewAll ? "All tickets for your centre" : "Tickets you raised or that are assigned to you"}
          </p>
        </div>

        {canCreate && <TicketCreateForm />}

        <ListToolbar
          id="tickets"
          label="Tickets"
          searchLabel="Search subject or ticket number"
          stateKey={stateKey}
          clearHref={basePath}
          filtered={filtered}
          total={total}
          noun={["ticket", "tickets"]}
          selects={([
            ["status", "Status", TICKET_STATUSES, status],
            ["priority", "Priority", TICKET_PRIORITIES, priority],
            ["type", "Type", TICKET_TYPES, type],
          ] as const).map(([name, text, options, value]) => ({
            name, label: text, value, any: "All", options: options.map((o) => [o, label(o)] as const),
          }))}
        >
          {/* Keep the column sort when filters are applied from the form. */}
          {current.sort && <input type="hidden" name="sort" value={current.sort} />}
          {current.dir && <input type="hidden" name="dir" value={current.dir} />}
        </ListToolbar>

        <div className={`${card} overflow-x-auto`}>
          {tickets.length === 0 ? (
            <EmptyState filtered={filtered} clearHref={basePath} none="No tickets yet." />
          ) : (
            <table className="w-full text-left">
              <caption className="sr-only">Support tickets. Column headers with links sort the table.</caption>
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  {([
                    ["Ticket", "created"], ["Subject", "subject"], ["Type", null], ["Priority", "priority"], ["Status", null],
                    ["SLA due", "sla"], ["Raised by", null], ["Assignee", null], ["Comments", null],
                  ] as const).map(([h, key]) =>
                    key ? (
                      <SortHeader
                        key={h} label={h} sortKey={key} sort={p.sort} dir={p.dir} base={basePath} current={current}
                        defaultDir={key === "subject" || key === "sla" ? "asc" : "desc"}
                        className="px-4 py-1 text-xs font-semibold uppercase text-gray-700 dark:text-gray-300"
                      />
                    ) : (
                      <th key={h} scope="col" className="px-4 py-3 text-xs font-semibold uppercase text-gray-700 dark:text-gray-300">{h}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/50 text-sm">
                    <td className="px-4 py-3 font-mono">
                      <Link href={`${basePath}/${t.id}`} className="text-blue-600 dark:text-blue-400 underline">
                        {t.ticketNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-900 dark:text-white">{t.subject}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{label(t.type)}</td>
                    <td className="px-4 py-3"><span className={`${badge} ${PRIORITY_BADGE[t.priority]}`}>{label(t.priority)}</span></td>
                    <td className="px-4 py-3"><span className={`${badge} ${STATUS_BADGE[t.status]}`}>{label(t.status)}</span></td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                      {t.slaDueAt.toLocaleString()}
                      {isTicketOverdue(t, now) && (
                        <span className={`${badge} ml-2 bg-red-600 text-white`}>Overdue</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{t.createdBy.name}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{t.assignedTo?.name ?? "Unassigned"}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{t._count.comments}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <Pager base={basePath} current={current} page={p.page} total={total} pageSize={p.take} />
      </main>
    </div>
  );
}
