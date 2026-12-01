import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import Header from "@/components/Header";
import TicketCreateForm from "./TicketCreateForm";
import {
  PRIORITY_BADGE, STATUS_BADGE, TICKET_PRIORITIES, TICKET_STATUSES, TICKET_TYPES,
  badge, card, input, button, isTicketOverdue, label,
} from "./ticketUi";

export type TicketFilters = { status?: string; priority?: string; type?: string };

const pick = <T extends string>(allowed: readonly T[], v?: string) =>
  allowed.includes(v as T) ? (v as T) : undefined;

/**
 * Ticket list shared by the supervisor, tutor and parent dashboards.
 * Scoping mirrors GET /api/tickets: own centre; VIEW_OWN users only see
 * tickets they created or are assigned to.
 */
export default async function TicketListPage({
  basePath,
  allowedRoles,
  filters,
}: {
  basePath: string;
  allowedRoles: Role[];
  filters: TicketFilters;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!allowedRoles.includes(user.role as Role)) redirect("/dashboard");

  const canViewAll = hasPermission(session, Permissions.TICKET_VIEW_ALL);
  const canCreate = hasPermission(session, Permissions.TICKET_CREATE);
  const status = pick(TICKET_STATUSES, filters.status);
  const priority = pick(TICKET_PRIORITIES, filters.priority);
  const type = pick(TICKET_TYPES, filters.type);

  const where: Prisma.TicketWhereInput = {
    centreId: user.centerId,
    ...(status && { status }),
    ...(priority && { priority }),
    ...(type && { type }),
    ...(!canViewAll && { OR: [{ createdById: user.id }, { assignedToId: user.id }] }),
  };

  const tickets = await prisma.ticket.findMany({
    where,
    include: {
      createdBy: { select: { name: true } },
      assignedTo: { select: { name: true } },
      _count: { select: { comments: canViewAll ? true : { where: { isInternal: false } } } },
    },
    orderBy: [{ priority: "desc" }, { slaDueAt: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  const now = new Date();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <Header user={{ name: user.name!, email: user.email!, role: user.role }} title="Support Tickets" />
      <main className="container mx-auto px-4 py-8 flex-1 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Support Tickets</h1>
          <p className="text-gray-600 dark:text-gray-400">
            {canViewAll ? "All tickets for your centre" : "Tickets you raised or that are assigned to you"}
          </p>
        </div>

        {canCreate && <TicketCreateForm />}

        <form method="get" className={`${card} p-4 flex flex-wrap gap-3 items-end`} aria-label="Filter tickets">
          {([
            ["status", "Status", TICKET_STATUSES, status],
            ["priority", "Priority", TICKET_PRIORITIES, priority],
            ["type", "Type", TICKET_TYPES, type],
          ] as const).map(([name, text, options, value]) => (
            <label key={name} className="flex flex-col text-sm text-gray-700 dark:text-gray-300">
              {text}
              <select name={name} defaultValue={value ?? ""} className={input}>
                <option value="">All</option>
                {options.map((o) => (
                  <option key={o} value={o}>{label(o)}</option>
                ))}
              </select>
            </label>
          ))}
          <button type="submit" className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>Apply</button>
          <Link href={basePath} className="text-sm text-blue-600 dark:text-blue-400 underline">Clear</Link>
        </form>

        <div className={`${card} overflow-x-auto`}>
          {tickets.length === 0 ? (
            <p className="p-6 text-gray-600 dark:text-gray-400">No tickets match these filters.</p>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  {["Ticket", "Subject", "Type", "Priority", "Status", "SLA due", "Raised by", "Assignee", "Comments"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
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
      </main>
    </div>
  );
}
