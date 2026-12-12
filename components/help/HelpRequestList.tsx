// @featuretrace:help-inbox — Help inbox: every help request a tutor (own sessions) or supervisor (centre) can see, URL-driven.
// Layer: frontend
// Data flow: searchParams → parseListParams(HELP_LIST_SPEC) → helpInboxWhere/OrderBy → HelpRequest (centre/tutor-scoped) → LinkCards
// Related: lib/help-inbox.ts, lib/list-params.ts, components/help/HelpRequestDetailPage.tsx,
//          app/dashboard/{tutor,supervisor}/help/page.tsx
// Tests: tests/help-inbox.spec.ts
import { formatInZone } from "@/lib/academic/timezone";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PageCrumb from "@/components/navigation/PageCrumb";
import { LinkCard, StatTile } from "@/components/ui/Card";
import { centreTimezone, dayRangeInZone, zonedParts } from "@/lib/academic/route-helpers";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import ListToolbar, { field, fieldLabel, textLink } from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { HELP_STATUS_LABEL, OPEN_HELP_STATUSES } from "@/lib/help-requests";
import { HELP_LIST_SPEC, HELP_PRIORITIES, formatDuration, helpInboxOrderBy, helpInboxWhere, median } from "@/lib/help-inbox";

const STATUS_OPTIONS = [["open", "Open"], ["all", "All"], ...Object.entries(HELP_STATUS_LABEL)] as const;
const isoDay = (d: Date, tz: string) => {
  const p = zonedParts(d, tz);
  return `${p.year}-${String(p.month + 1).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
};

export default async function HelpRequestList({
  basePath, allowedRoles, searchParams,
}: { basePath: string; allowedRoles: Role[]; searchParams: SearchParams }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!allowedRoles.includes(user.role as Role)) redirect("/dashboard");

  const tz = await centreTimezone(user.centerId);
  const p = parseListParams(searchParams, HELP_LIST_SPEC);
  const where = helpInboxWhere(user, p, tz);
  const centreView = user.role !== "TEACHER";
  const now = new Date();
  const today = dayRangeInZone(now, tz);

  const [total, rows, openCount, ackedToday] = await Promise.all([
    prisma.helpRequest.count({ where }),
    prisma.helpRequest.findMany({
      where,
      orderBy: helpInboxOrderBy(p),
      skip: p.skip,
      take: p.take,
      select: {
        id: true, status: true, priority: true, message: true, createdAt: true, acknowledgedAt: true, resolvedAt: true,
        student: { select: { name: true } },
        session: { select: { title: true } },
        exercise: { select: { title: true } },
      },
    }),
    centreView ? prisma.helpRequest.count({ where: helpInboxWhere(user, parseListParams({}, HELP_LIST_SPEC), tz) }) : 0,
    centreView
      ? prisma.helpRequest.findMany({
          where: { ...helpInboxWhere(user, parseListParams({ status: "all" }, HELP_LIST_SPEC), tz), createdAt: { gte: today.start, lt: today.end }, acknowledgedAt: { not: null } },
          select: { createdAt: true, acknowledgedAt: true },
        })
      : [],
  ]);

  const { current, filtered, stateKey } = listState(p, HELP_LIST_SPEC);
  const medianAck = median(ackedToday.map((r) => r.acknowledgedAt!.getTime() - r.createdAt.getTime()));
  const todayIso = isoDay(now, tz);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <PageCrumb label="Help requests" />
      <main id="main-content" className="scroll-mt-20 container mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Help requests</h1>
          <p className="text-gray-700 dark:text-gray-300">
            {centreView ? "Every help request in your centre." : "Help requests from your sessions."}
          </p>
        </div>

        {centreView && (
          <div className="grid gap-4 sm:grid-cols-2">
            <StatTile href={basePath} value={openCount} label="Open now" valueClassName="text-red-700 dark:text-red-300" />
            <StatTile
              href={`${basePath}?status=all&from=${todayIso}&to=${todayIso}`}
              value={medianAck === null ? "—" : formatDuration(medianAck)}
              label="Median time to acknowledge today"
              valueClassName="text-blue-800 dark:text-blue-200"
            />
          </div>
        )}

        <ListToolbar
          id="help"
          label="Help requests"
          searchLabel="Search student or message"
          stateKey={stateKey}
          clearHref={basePath}
          filtered={filtered}
          total={total}
          noun={["request", "requests"]}
          selects={[
            { name: "status", label: "Status", value: p.filters.status, options: STATUS_OPTIONS },
            { name: "priority", label: "Priority", value: p.filters.priority, any: "Any", options: HELP_PRIORITIES.map((v) => [v, v.toLowerCase()] as const) },
          ]}
        >
          <div>
            <label htmlFor="help-from" className={fieldLabel}>From</label>
            <input id="help-from" type="date" name="from" defaultValue={p.filters.from} className={field} />
          </div>
          <div>
            <label htmlFor="help-to" className={fieldLabel}>To</label>
            <input id="help-to" type="date" name="to" defaultValue={p.filters.to} className={field} />
          </div>
          <div>
            <label htmlFor="help-sort" className={fieldLabel}>Sort by</label>
            <select id="help-sort" name="sort" defaultValue={p.sort} className={field}>
              <option value="created">Time asked</option>
              <option value="priority">Priority</option>
            </select>
          </div>
          <div>
            <label htmlFor="help-dir" className={fieldLabel}>Order</label>
            <select id="help-dir" name="dir" defaultValue={p.dir} className={field}>
              <option value="asc">Oldest or lowest first</option>
              <option value="desc">Newest or highest first</option>
            </select>
          </div>
        </ListToolbar>

        {total === 0 ? (
          <EmptyState
            filtered={filtered}
            clearHref={basePath}
            none="All clear — nobody is waiting for help."
            noneAction={<Link href={`${basePath}?status=RESOLVED&sort=created&dir=desc`} className={textLink}>See helped requests</Link>}
          />
        ) : (
          <ul className="space-y-3">
            {rows.map((r) => {
              const open = (OPEN_HELP_STATUSES as readonly string[]).includes(r.status);
              return (
                <li key={r.id}>
                  <LinkCard href={`${basePath}/${r.id}`} title={r.student.name} as="h2" badge={HELP_STATUS_LABEL[r.status]}>
                    <span className="mt-1 block line-clamp-2 text-gray-800 dark:text-gray-200">
                      {r.message || "No message — just asked for help."}
                    </span>
                    <span className="mt-1 block text-sm text-gray-700 dark:text-gray-300">
                      {r.session.title}
                      {r.exercise && ` · ${r.exercise.title}`}
                      {` · ${r.priority.toLowerCase()} priority · `}
                      {open
                        ? `waiting ${formatDuration(now.getTime() - r.createdAt.getTime())}`
                        : <time dateTime={r.createdAt.toISOString()}>{formatInZone(r.createdAt, tz, "dateTime")}</time>}
                    </span>
                    {centreView && (
                      <span className="mt-1 block text-sm text-gray-700 dark:text-gray-300">
                        Acknowledged {r.acknowledgedAt ? `in ${formatDuration(r.acknowledgedAt.getTime() - r.createdAt.getTime())}` : "—"}
                        {" · "}Resolved {r.resolvedAt ? `in ${formatDuration(r.resolvedAt.getTime() - r.createdAt.getTime())}` : "—"}
                      </span>
                    )}
                  </LinkCard>
                </li>
              );
            })}
          </ul>
        )}

        <Pager base={basePath} current={current} page={p.page} total={total} pageSize={p.take} />
      </main>
    </div>
  );
}
