import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import Header from "@/components/Header";
import TicketDetailControls from "./TicketDetailControls";
import { PRIORITY_BADGE, STATUS_BADGE, badge, card, isTicketOverdue, label } from "./ticketUi";

/**
 * Ticket detail shared by the supervisor, tutor and parent dashboards.
 * Access mirrors GET /api/tickets/[id]; internal comments only for TICKET_VIEW_ALL.
 */
export default async function TicketDetailPage({
  id,
  basePath,
  allowedRoles,
}: {
  id: string;
  basePath: string;
  allowedRoles: Role[];
}) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!allowedRoles.includes(user.role as Role)) redirect("/dashboard");

  const canViewAll = hasPermission(session, Permissions.TICKET_VIEW_ALL);
  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      createdBy: { select: { name: true, email: true } },
      assignedTo: { select: { id: true, name: true } },
      comments: {
        where: canViewAll ? undefined : { isInternal: false },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  // 404 (not 403) so ticket ids from other centres/users aren't confirmable.
  if (!ticket || (user.role !== "SUPER_ADMIN" && ticket.centreId !== user.centerId)) notFound();
  if (!canViewAll && ticket.createdById !== user.id && ticket.assignedToId !== user.id) notFound();

  const canUpdate = hasPermission(session, Permissions.TICKET_UPDATE);
  const canAssign = hasPermission(session, Permissions.TICKET_ASSIGN);
  const assignees = canAssign
    ? await prisma.user.findMany({
        where: {
          centerId: ticket.centreId,
          role: { in: ["CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN", "TEACHER"] },
        },
        select: { id: true, name: true, role: true },
        orderBy: { name: "asc" },
      })
    : [];
  const overdue = isTicketOverdue(ticket);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <Header
        user={{ name: user.name!, email: user.email!, role: user.role }}
        breadcrumbs={[{ label: "Tickets", href: basePath }, { label: ticket.ticketNumber }]}
      />
      <main className="container mx-auto px-4 py-8 flex-1 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 space-y-6">
          <div className={`${card} p-6 space-y-3`}>
            <Link href={basePath} className="text-sm text-blue-600 dark:text-blue-400 underline">← All tickets</Link>
            <p className="font-mono text-sm text-gray-500">{ticket.ticketNumber}</p>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{ticket.subject}</h1>
            <div className="flex flex-wrap gap-2">
              <span className={`${badge} ${STATUS_BADGE[ticket.status]}`}>{label(ticket.status)}</span>
              <span className={`${badge} ${PRIORITY_BADGE[ticket.priority]}`}>{label(ticket.priority)}</span>
              <span className={`${badge} bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200`}>{label(ticket.type)}</span>
              {overdue && <span className={`${badge} bg-red-600 text-white`}>Overdue</span>}
            </div>
            <p className="whitespace-pre-wrap text-gray-800 dark:text-gray-200">{ticket.description}</p>
            {ticket.resolution && (
              <div className="rounded-lg bg-green-50 dark:bg-green-900/20 p-3">
                <p className="text-sm font-semibold text-green-800 dark:text-green-300">Resolution</p>
                <p className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200">{ticket.resolution}</p>
              </div>
            )}
          </div>

          <div className={`${card} p-6`}>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Comments ({ticket.comments.length})</h2>
            {ticket.comments.length === 0 && <p className="text-gray-600 dark:text-gray-400 text-sm">No comments yet.</p>}
            <ol className="space-y-4">
              {ticket.comments.map((c) => (
                <li
                  key={c.id}
                  className={`rounded-lg p-3 ${c.isInternal ? "bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800" : "bg-gray-50 dark:bg-gray-900"}`}
                >
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    <span className="font-semibold text-gray-700 dark:text-gray-200">{c.userName}</span>
                    {" · "}
                    {c.createdAt.toLocaleString()}
                    {c.isInternal && <span className={`${badge} ml-2 bg-amber-200 text-amber-900`}>Internal</span>}
                  </p>
                  <p className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200 mt-1">{c.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <aside className="space-y-6">
          <dl className={`${card} p-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm`}>
            <dt className="text-gray-500">Raised by</dt>
            <dd className="text-gray-900 dark:text-white">{ticket.createdBy.name}</dd>
            <dt className="text-gray-500">Assignee</dt>
            <dd className="text-gray-900 dark:text-white">{ticket.assignedTo?.name ?? "Unassigned"}</dd>
            <dt className="text-gray-500">Created</dt>
            <dd className="text-gray-900 dark:text-white">{ticket.createdAt.toLocaleString()}</dd>
            <dt className="text-gray-500">SLA due</dt>
            <dd className={overdue ? "text-red-600 font-semibold" : "text-gray-900 dark:text-white"}>
              {ticket.slaDueAt.toLocaleString()}
            </dd>
          </dl>
          <TicketDetailControls
            ticket={{
              id: ticket.id,
              status: ticket.status,
              priority: ticket.priority,
              assignedToId: ticket.assignedTo?.id ?? null,
              resolution: ticket.resolution,
            }}
            canUpdate={canUpdate}
            canAssign={canAssign}
            canClose={hasPermission(session, Permissions.TICKET_CLOSE)}
            canInternal={canViewAll}
            assignees={assignees}
          />
        </aside>
      </main>
    </div>
  );
}
