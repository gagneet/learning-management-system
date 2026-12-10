// @featuretrace:tickets — Ticket list (template B) shared by the supervisor, tutor and parent dashboards: filters/sort/pages in the
// URL, status and priority chips in words, and an SLA escalation chip (Escalated / Past SLA / Due soon).
// Layer: frontend
// @featuretrace:super-admin-scope — OPS-12: a super admin sees every centre's tickets (Centre column, Centre filter ?centreId=).
// Related: components/tickets/ticketUi.ts, lib/list-specs.ts (TICKETS_SPEC), components/list/*
// Tests: tests/api/ticket-ui.test.ts, tests/ux-lists.spec.ts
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
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { centreOptions, centreScope } from "@/lib/centre-scope";
import {
  PRIORITY_BADGE, STATUS_BADGE, TICKET_PRIORITIES, TICKET_STATUSES, ticketTypeOptions, ticketTypeWord,
  badge, label, slaChip,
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
  audience = "staff",
}: {
  basePath: string;
  allowedRoles: Role[];
  searchParams: SearchParams;
  /** Parents get the 32/40 page padding. */
  audience?: "staff" | "student";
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
  // OPS-12: undefined = every centre (a super admin with no centre filter); everyone else is held to their own centre.
  const centres = await centreOptions(session);
  const centreId = centreScope(session, p.filters.centreId, centres);
  const centreName = new Map(centres.map((c) => [c.id, c.name]));
  const showCentre = centres.length > 0 && !centreId;
  const timeZone = await centreTimezone(centreId ?? user.centerId);
  const tzOf = (id: string) => centres.find((c) => c.id === id)?.timezone ?? timeZone;

  const where: Prisma.TicketWhereInput = {
    centreId,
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
    <ListPage
      audience={audience}
      eyebrow="Support"
      title="Support Tickets"
      description={canViewAll ? `All tickets for ${centres.length === 0 ? "your centre" : centreId ? centreName.get(centreId) : "every centre"}, most urgent first.` : "Tickets you raised or that are assigned to you."}
      toolbar={
        <>
          {canCreate && <TicketCreateForm parent={user.role === "PARENT"} />}
          <ListToolbar
            id="tickets"
            label="Tickets"
            searchLabel="Search subject or ticket number"
            stateKey={stateKey}
            clearHref={basePath}
            filtered={filtered}
            total={total}
            noun={["ticket", "tickets"]}
            selects={[
              ...([
                ["status", "Status", TICKET_STATUSES, status],
                ["priority", "Priority", TICKET_PRIORITIES, priority],
              ] as const).map(([name, text, options, value]) => ({
                name, label: text, value, any: "All", options: options.map((o) => [o, label(o)] as const),
              })),
              { name: "type", label: "Type", value: type, any: "All", options: ticketTypeOptions(user.role === "PARENT") },
              ...(centres.length > 0
                ? [{ name: "centreId", label: "Centre", value: centreId, any: "All centres", options: centres.map((c) => [c.id, c.name] as const) }]
                : []),
            ]}
          >
            {/* Keep the column sort when filters are applied from the form. */}
            {current.sort && <input type="hidden" name="sort" value={current.sort} />}
            {current.dir && <input type="hidden" name="dir" value={current.dir} />}
          </ListToolbar>
        </>
      }
      pager={<Pager base={basePath} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      {tickets.length === 0 ? (
        <EmptyState filtered={filtered} clearHref={basePath} none="No tickets yet." />
      ) : (
        <DataTable caption="Support tickets. Column headers with links sort the table." minWidth={980}>
          <thead>
            <tr>
              {([
                ["Ticket", "created"], ["Subject", "subject"], ...(showCentre ? [["Centre", null] as const] : []), ["Type", null], ["Priority", "priority"], ["Status", null],
                ["SLA due", "sla"], ["Raised by", null], ["Assignee", null], ["Comments", null],
              ] as const).map(([h, key]) =>
                key ? (
                  <SortHeader
                    key={h} label={h} sortKey={key} sort={p.sort} dir={p.dir} base={basePath} current={current}
                    defaultDir={key === "subject" || key === "sla" ? "asc" : "desc"}
                    className={TH}
                  />
                ) : (
                  <th key={h} scope="col" className={TH}>{h}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {tickets.map((t) => {
              const sla = slaChip(t, now);
              return (
                <tr key={t.id} className="hover:bg-paper dark:hover:bg-gray-900/50">
                  <td className={TD}>
                    <Link href={`${basePath}/${t.id}`} className="inline-flex min-h-11 items-center font-mono font-semibold text-[var(--role-ink,#0E6E78)] underline underline-offset-4 dark:text-blue-300">
                      {t.ticketNumber}
                    </Link>
                  </td>
                  <td className={`${TD} font-medium`}>{t.subject}</td>
                  {showCentre && <td className={TD}>{centreName.get(t.centreId) ?? "—"}</td>}
                  <td className={`${TD} text-ink-2 dark:text-gray-300`}>{ticketTypeWord(t.type, user.role === "PARENT")}</td>
                  <td className={TD}><span className={`${badge} ${PRIORITY_BADGE[t.priority]}`}>{label(t.priority)}</span></td>
                  <td className={TD}><span className={`${badge} ${STATUS_BADGE[t.status]}`}>{label(t.status)}</span></td>
                  <td className={`${TD} whitespace-nowrap`}>
                    <span className="font-mono text-xs text-ink-2 dark:text-gray-300">{formatInZone(t.slaDueAt, tzOf(t.centreId), "dateTime")}</span>
                    {sla && <span data-testid="sla-chip" className={`${badge} ${sla.cls} ml-2`}>{sla.label}</span>}
                  </td>
                  <td className={`${TD} text-ink-2 dark:text-gray-300`}>{t.createdBy.name}</td>
                  <td className={`${TD} text-ink-2 dark:text-gray-300`}>{t.assignedTo?.name ?? "Unassigned"}</td>
                  <td className={`${TD} tabular-nums text-ink-2 dark:text-gray-300`}>{t._count.comments}</td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
    </ListPage>
  );
}
