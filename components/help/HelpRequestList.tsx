// @featuretrace:help-inbox — Help inbox: every help request a tutor (own sessions) or supervisor (centre) can see, URL-driven.
// Layer: frontend
// Data flow: searchParams → parseListParams(HELP_LIST_SPEC) → helpInboxWhere/OrderBy → HelpRequest (centre/tutor-scoped) → LinkCards
// Related: lib/help-inbox.ts, lib/list-params.ts, components/help/HelpRequestDetailPage.tsx,
//          app/dashboard/{tutor,supervisor}/help/page.tsx
// Tests: tests/help-inbox.spec.ts
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PageCrumb from "@/components/navigation/PageCrumb";
import LinkCard from "@/components/ui/LinkCard";
import { centreTimezone, dayRangeInZone, zonedParts } from "@/lib/academic/route-helpers";
import { listHref, parseListParams, type SearchParams } from "@/lib/list-params";
import { HELP_STATUS_LABEL, OPEN_HELP_STATUSES } from "@/lib/help-requests";
import { HELP_LIST_SPEC, HELP_PRIORITIES, formatDuration, helpInboxOrderBy, helpInboxWhere, median } from "@/lib/help-inbox";

const card = "rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800";
const field = "min-h-11 rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white";
const lbl = "block text-sm font-medium text-gray-700 dark:text-gray-200";
const link = "inline-flex min-h-11 items-center font-semibold text-blue-700 underline dark:text-blue-300";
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

  const pages = Math.max(1, Math.ceil(total / p.take));
  const current: Record<string, string | undefined> = {
    q: p.q || undefined, sort: p.sort === HELP_LIST_SPEC.defaultSort ? undefined : p.sort,
    dir: p.dir === HELP_LIST_SPEC.defaultDir ? undefined : p.dir, ...p.filters,
    status: p.filters.status === "open" ? undefined : p.filters.status, page: String(p.page),
  };
  const filtered = !!(p.q || p.filters.priority || p.filters.from || p.filters.to || p.filters.status !== "open");
  const medianAck = median(ackedToday.map((r) => r.acknowledgedAt!.getTime() - r.createdAt.getTime()));
  const todayIso = isoDay(now, tz);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <PageCrumb label="Help requests" />
      <main className="container mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Help requests</h1>
          <p className="text-gray-700 dark:text-gray-300">
            {centreView ? "Every help request in your centre." : "Help requests from your sessions."}
          </p>
        </div>

        {centreView && (
          <div className="grid gap-4 sm:grid-cols-2">
            <LinkCard href={basePath} className="border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
              <span className="block text-3xl font-bold text-red-700 dark:text-red-300">{openCount}</span>
              <span className="text-gray-800 dark:text-gray-200">Open now</span>
            </LinkCard>
            <LinkCard href={`${basePath}?status=all&from=${todayIso}&to=${todayIso}`} className="border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
              <span className="block text-3xl font-bold text-blue-800 dark:text-blue-200">{medianAck === null ? "—" : formatDuration(medianAck)}</span>
              <span className="text-gray-800 dark:text-gray-200">Median time to acknowledge today</span>
            </LinkCard>
          </div>
        )}

        {/* key: re-mount on client navigation so the fields show the new URL, not the last one */}
        <form key={JSON.stringify(p)} method="get" role="search" aria-label="Help requests" className={`${card} flex flex-wrap items-end gap-3`}>
          <div className="min-w-48 flex-1">
            <label htmlFor="help-q" className={lbl}>Search student or message</label>
            <input id="help-q" type="search" name="q" defaultValue={p.q} maxLength={100} className={`${field} w-full`} />
          </div>
          <div>
            <label htmlFor="help-status" className={lbl}>Status</label>
            <select id="help-status" name="status" defaultValue={p.filters.status} className={field}>
              {STATUS_OPTIONS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="help-priority" className={lbl}>Priority</label>
            <select id="help-priority" name="priority" defaultValue={p.filters.priority ?? ""} className={field}>
              <option value="">Any</option>
              {HELP_PRIORITIES.map((v) => <option key={v} value={v}>{v.toLowerCase()}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="help-from" className={lbl}>From</label>
            <input id="help-from" type="date" name="from" defaultValue={p.filters.from} className={field} />
          </div>
          <div>
            <label htmlFor="help-to" className={lbl}>To</label>
            <input id="help-to" type="date" name="to" defaultValue={p.filters.to} className={field} />
          </div>
          <div>
            <label htmlFor="help-sort" className={lbl}>Sort by</label>
            <select id="help-sort" name="sort" defaultValue={p.sort} className={field}>
              <option value="created">Time asked</option>
              <option value="priority">Priority</option>
            </select>
          </div>
          <div>
            <label htmlFor="help-dir" className={lbl}>Order</label>
            <select id="help-dir" name="dir" defaultValue={p.dir} className={field}>
              <option value="asc">Oldest or lowest first</option>
              <option value="desc">Newest or highest first</option>
            </select>
          </div>
          <button type="submit" className="min-h-11 rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400">
            Apply
          </button>
          {filtered && <Link href={basePath} className={link}>Clear</Link>}
        </form>

        <p role="status" className="font-medium text-gray-800 dark:text-gray-200">
          {total === 1 ? "1 request" : `${total} requests`}
        </p>

        {total === 0 ? (
          <div className={`${card} text-center`}>
            {filtered ? (
              <>
                <p className="text-lg text-gray-900 dark:text-white">No requests match.</p>
                <Link href={basePath} className={link}>Clear search and filters</Link>
              </>
            ) : (
              <>
                <p className="text-lg text-gray-900 dark:text-white">All clear — nobody is waiting for help.</p>
                <Link href={`${basePath}?status=RESOLVED&sort=created&dir=desc`} className={link}>See helped requests</Link>
              </>
            )}
          </div>
        ) : (
          <ul className="space-y-3">
            {rows.map((r) => {
              const open = (OPEN_HELP_STATUSES as readonly string[]).includes(r.status);
              return (
                <li key={r.id}>
                  <LinkCard href={`${basePath}/${r.id}`} className="border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
                    <span className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-lg font-semibold text-gray-900 dark:text-white">{r.student.name}</span>
                      <span className="rounded-full bg-blue-100 px-3 py-0.5 text-sm font-semibold text-blue-900 dark:bg-blue-900/40 dark:text-blue-100">
                        {HELP_STATUS_LABEL[r.status]}
                      </span>
                    </span>
                    <span className="mt-1 block line-clamp-2 text-gray-800 dark:text-gray-200">
                      {r.message || "No message — just asked for help."}
                    </span>
                    <span className="mt-1 block text-sm text-gray-700 dark:text-gray-300">
                      {r.session.title}
                      {r.exercise && ` · ${r.exercise.title}`}
                      {` · ${r.priority.toLowerCase()} priority · `}
                      {open
                        ? `waiting ${formatDuration(now.getTime() - r.createdAt.getTime())}`
                        : <time dateTime={r.createdAt.toISOString()}>{r.createdAt.toLocaleString("en-AU", { timeZone: tz, dateStyle: "medium", timeStyle: "short" })}</time>}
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

        {pages > 1 && (
          <nav aria-label="Pages" className="flex items-center justify-between">
            {p.page > 1 ? <Link href={listHref(basePath, current, { page: String(p.page - 1) })} className={link}>← Previous</Link> : <span />}
            <span className="text-gray-800 dark:text-gray-200">Page {p.page} of {pages}</span>
            {p.page < pages ? <Link href={listHref(basePath, current, { page: String(p.page + 1) })} className={link}>Next →</Link> : <span />}
          </nav>
        )}
      </main>
    </div>
  );
}
