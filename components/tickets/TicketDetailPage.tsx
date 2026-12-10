// @featuretrace:tickets — Ticket detail (template C): record header with status, priority and SLA escalation chips, description,
// comments, details and the manage / comment forms.
// Layer: frontend
// Related: components/tickets/TicketDetailControls.tsx, components/tickets/ticketUi.ts
import { LifeBuoy } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import TicketDetailControls from "./TicketDetailControls";
import { PRIORITY_BADGE, STATUS_BADGE, badge, card, isTicketOverdue, label, slaChip } from "./ticketUi";
import { PageBody, RecordHeader } from "@/components/templates";
import PageCrumb from "@/components/navigation/PageCrumb";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";

/**
 * Ticket detail shared by the supervisor, tutor and parent dashboards.
 * Access mirrors GET /api/tickets/[id]; internal comments only for TICKET_VIEW_ALL.
 */
export default async function TicketDetailPage({
  id,
  basePath,
  allowedRoles,
  audience = "staff",
}: {
  id: string;
  basePath: string;
  allowedRoles: Role[];
  /** Parents get the 32/40 page padding. */
  audience?: "staff" | "student";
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
  // OPS-12: the ticket's own centre zone (a super admin opens tickets from every centre).
  const timeZone = await centreTimezone(ticket.centreId);
  const stamp = (d: Date) => formatInZone(d, timeZone, "dateTime");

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

  const sla = slaChip(ticket);
  const DT = "font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400";
  const DD = "text-[13px] text-ink dark:text-gray-100";

  return (
    <PageBody audience={audience}>
      <PageCrumb label={ticket.ticketNumber} />
      <RecordHeader
        name={ticket.subject}
        crumb={false}
        icon={<LifeBuoy className="h-6 w-6" />}
        eyebrow={ticket.ticketNumber}
        meta={`Raised by ${ticket.createdBy.name ?? "Unknown"} · ${stamp(ticket.createdAt)}`}
        chips={
          <>
            <span className={`${badge} ${STATUS_BADGE[ticket.status]}`}>{label(ticket.status)}</span>
            <span className={`${badge} ${PRIORITY_BADGE[ticket.priority]}`}>{label(ticket.priority)} priority</span>
            <span className={`${badge} bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200`}>{label(ticket.type)}</span>
            {sla && <span data-testid="sla-chip" className={`${badge} ${sla.cls}`}>{sla.label}</span>}
          </>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="flex flex-col gap-5" aria-label="Ticket">
          <div className={`${card} flex flex-col gap-4 p-5`}>
            <h2 className="text-base font-semibold text-ink dark:text-white">Description</h2>
            <p className="whitespace-pre-wrap text-sm text-ink dark:text-gray-100">{ticket.description}</p>
            {ticket.resolution && (
              <div className="rounded-xl border border-[#CFE6D8] bg-[#E9F5EE] px-4 py-3 dark:border-green-800 dark:bg-green-950/40">
                <p className="text-sm font-semibold text-[#1F5C39] dark:text-green-200">Resolution</p>
                <p className="whitespace-pre-wrap text-sm text-ink dark:text-gray-100">{ticket.resolution}</p>
              </div>
            )}
          </div>

          <div className={`${card} p-5`}>
            <h2 className="mb-3 text-base font-semibold text-ink dark:text-white">Comments ({ticket.comments.length})</h2>
            {ticket.comments.length === 0 && <p className="text-sm text-ink-2 dark:text-gray-300">No comments yet.</p>}
            <ol className="flex flex-col gap-3">
              {ticket.comments.map((c) => (
                <li
                  key={c.id}
                  className={`rounded-xl px-4 py-3 ${c.isInternal ? "border border-[#EBD9A4] bg-[#FCF5DD] dark:border-amber-800 dark:bg-amber-950/40" : "bg-paper dark:bg-gray-900"}`}
                >
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-2 dark:text-gray-300">
                    <span className="font-semibold text-ink dark:text-white">{c.userName}</span>
                    <span className="font-mono">{stamp(c.createdAt)}</span>
                    {c.isInternal && <span className={`${badge} bg-[#6B4E05] text-white`}>Internal</span>}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-ink dark:text-gray-100">{c.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <aside className="flex flex-col gap-5" aria-label="Details and actions">
          <dl className={`${card} grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-2.5 p-5`}>
            <dt className={DT}>Raised by</dt>
            <dd className={DD}>{ticket.createdBy.name}</dd>
            <dt className={DT}>Assignee</dt>
            <dd className={DD}>{ticket.assignedTo?.name ?? "Unassigned"}</dd>
            <dt className={DT}>Created</dt>
            <dd className={`${DD} font-mono text-xs`}>{stamp(ticket.createdAt)}</dd>
            <dt className={DT}>SLA due</dt>
            <dd className={`${DD} font-mono text-xs ${overdue ? "font-semibold text-[#9B2A20] dark:text-red-300" : ""}`}>
              {stamp(ticket.slaDueAt)}
              {overdue && <span className="sr-only"> (past SLA)</span>}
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
      </div>
    </PageBody>
  );
}
