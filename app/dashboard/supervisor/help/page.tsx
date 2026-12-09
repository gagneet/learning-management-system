// @featuretrace:help-inbox — Supervisor help queue (template D): every help request in the centre, URL-driven like the shared inbox,
// with the selected request (?id=) in the middle and the staff steps (On my way / Helping now / Helped + reply) on the right.
// Layer: frontend
// Data flow: searchParams → parseListParams(HELP_LIST_SPEC) → helpInboxWhere/OrderBy (centre) → queue rows → HelpRequestActions
// Related: lib/help-inbox.ts, lib/help-requests.ts, components/help/HelpRequestList.tsx (the tutor inbox, same filters),
//          components/help/HelpRequestActions.tsx, components/templates/QueueLayout.tsx
// Tests: tests/help-inbox.spec.ts
import { formatInZone } from "@/lib/academic/timezone";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PageCrumb from "@/components/navigation/PageCrumb";
import { centreTimezone, dayRangeInZone, zonedParts } from "@/lib/academic/route-helpers";
import { listHref, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import ListToolbar, { field, fieldLabel, textLink } from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import HelpRequestActions from "@/components/help/HelpRequestActions";
import { QueueLayout, queueRowClass } from "@/components/templates";
import { HELP_STATUS_LABEL, OPEN_HELP_STATUSES, helpActions } from "@/lib/help-requests";
import { HELP_LIST_SPEC, HELP_PRIORITIES, formatDuration, helpInboxOrderBy, helpInboxWhere, median } from "@/lib/help-inbox";

const BASE = "/dashboard/supervisor/help";
const ROLES = ["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"];
const STATUS_OPTIONS = [["open", "Open"], ["all", "All"], ...Object.entries(HELP_STATUS_LABEL)] as const;
const PRIORITY_CHIP: Record<string, string> = {
  URGENT: "bg-[#C2362B] text-white",
  HIGH: "bg-[#FDF1E6] text-[#7E3D12] dark:bg-orange-950/60 dark:text-orange-200",
  MEDIUM: "bg-[#EAF0FA] text-[#1E4A94] dark:bg-blue-950/60 dark:text-blue-200",
  LOW: "bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200",
};
const CHIP = "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold";
const isoDay = (d: Date, tz: string) => {
  const p = zonedParts(d, tz);
  return `${p.year}-${String(p.month + 1).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
};

export default async function SupervisorHelpQueuePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!ROLES.includes(user.role)) redirect("/dashboard");

  const sp = await searchParams;
  const tz = await centreTimezone(user.centerId);
  const p = parseListParams(sp, HELP_LIST_SPEC);
  const where = helpInboxWhere(user, p, tz);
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
        id: true, status: true, priority: true, message: true, responseText: true, createdAt: true, acknowledgedAt: true, resolvedAt: true,
        student: { select: { name: true } },
        session: { select: { title: true, tutor: { select: { name: true } } } },
        exercise: { select: { title: true } },
      },
    }),
    prisma.helpRequest.count({ where: helpInboxWhere(user, parseListParams({}, HELP_LIST_SPEC), tz) }),
    prisma.helpRequest.findMany({
      where: { ...helpInboxWhere(user, parseListParams({ status: "all" }, HELP_LIST_SPEC), tz), createdAt: { gte: today.start, lt: today.end }, acknowledgedAt: { not: null } },
      select: { createdAt: true, acknowledgedAt: true },
    }),
  ]);

  const { current, filtered, stateKey } = listState(p, HELP_LIST_SPEC);
  const medianAck = median(ackedToday.map((r) => r.acknowledgedAt!.getTime() - r.createdAt.getTime()));
  const todayIso = isoDay(now, tz);
  const wanted = typeof sp.id === "string" ? sp.id : undefined;
  const sel = rows.find((r) => r.id === wanted) ?? rows[0] ?? null;
  const isOpen = (s: string) => (OPEN_HELP_STATUSES as readonly string[]).includes(s);
  const timings = (r: (typeof rows)[number]) =>
    `Acknowledged ${r.acknowledgedAt ? `in ${formatDuration(r.acknowledgedAt.getTime() - r.createdAt.getTime())}` : "—"} · Resolved ${
      r.resolvedAt ? `in ${formatDuration(r.resolvedAt.getTime() - r.createdAt.getTime())}` : "—"
    }`;
  const when = (d: Date) => formatInZone(d, tz, "dateTime");

  return (
    <QueueLayout
      listLabel="Help requests"
      header={
        <div className="flex flex-col gap-4">
          <PageCrumb label="Help requests" />
          <div className="flex flex-wrap items-center gap-5">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-xs uppercase tracking-[0.04em] text-ink-3 dark:text-gray-400">Centre</p>
              <h1 className="text-[22px] font-semibold text-ink dark:text-white">Help requests</h1>
            </div>
            <ul className="flex flex-wrap gap-3 text-[13px]">
              <li>
                <Link href={BASE} className="flex min-h-11 flex-col justify-center rounded-[10px] border border-[#F4C7C2] bg-[#FDECEA] px-3 py-1.5 text-[#9B2A20] hover:border-[#C2362B] dark:border-red-800 dark:bg-red-950/40 dark:text-red-100">
                  <span className="text-xl font-semibold leading-tight">{openCount}</span>
                  <span>Open now</span>
                </Link>
              </li>
              <li>
                <Link href={`${BASE}?status=all&from=${todayIso}&to=${todayIso}`} className="flex min-h-11 flex-col justify-center rounded-[10px] border border-line bg-white px-3 py-1.5 text-ink-2 hover:border-line-hover dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200">
                  <span className="text-xl font-semibold leading-tight text-ink dark:text-white">{medianAck === null ? "—" : formatDuration(medianAck)}</span>
                  <span>Median time to acknowledge today</span>
                </Link>
              </li>
            </ul>
          </div>
          <ListToolbar
            id="help"
            label="Help requests"
            searchLabel="Search student or message"
            stateKey={stateKey}
            clearHref={BASE}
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
        </div>
      }
      list={
        total === 0 ? (
          <div className="p-4">
            <EmptyState
              filtered={filtered}
              clearHref={BASE}
              none="All clear — nobody is waiting for help."
              noneAction={<Link href={`${BASE}?status=RESOLVED&sort=created&dir=desc`} className={textLink}>See helped requests</Link>}
            />
          </div>
        ) : (
          <>
            <ul>
              {rows.map((r) => (
                <li key={r.id}>
                  <Link href={listHref(BASE, current, { id: r.id, page: current.page })} scroll={false} aria-current={r.id === sel?.id ? "true" : undefined} className={queueRowClass(r.id === sel?.id)}>
                    <span className="flex items-baseline gap-2">
                      <span className="flex-1 text-sm font-semibold text-ink dark:text-white">{r.student.name}</span>
                      <span className="font-mono text-xs text-ink-2 dark:text-gray-300">
                        {isOpen(r.status) ? `waiting ${formatDuration(now.getTime() - r.createdAt.getTime())}` : <time dateTime={r.createdAt.toISOString()}>{when(r.createdAt)}</time>}
                      </span>
                    </span>
                    <span className="line-clamp-2 text-[13px] text-ink dark:text-gray-100">{r.message || "No message — just asked for help."}</span>
                    <span className="text-xs text-ink-2 dark:text-gray-300">{r.session.title}{r.exercise && ` · ${r.exercise.title}`}</span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className={`${CHIP} bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200`}>{HELP_STATUS_LABEL[r.status]}</span>
                      <span className={`${CHIP} ${PRIORITY_CHIP[r.priority] ?? PRIORITY_CHIP.LOW}`}>{r.priority.toLowerCase()} priority</span>
                    </span>
                    <span className="text-xs text-ink-2 dark:text-gray-300">{timings(r)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="px-4 py-2">
              <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
            </div>
          </>
        )
      }
      preview={
        sel ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold text-ink dark:text-white">{sel.student.name} asked for help</h2>
              <span className={`${CHIP} bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200`}>{HELP_STATUS_LABEL[sel.status]}</span>
            </div>
            <p className="whitespace-pre-wrap rounded-card border border-line bg-white p-5 font-read text-[15px] text-ink dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100">
              {sel.message || "No message — just asked for help."}
            </p>
            {sel.responseText && (
              <div className="rounded-xl border border-[#C9D8F0] bg-[#EAF0FA] px-4 py-3 text-sm text-[#1E4A94] dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100">
                <p className="font-semibold">Reply</p>
                <p className="whitespace-pre-wrap">{sel.responseText}</p>
              </div>
            )}
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[13px]">
              <dt className="text-ink-2 dark:text-gray-300">Session</dt>
              <dd className="text-ink dark:text-gray-100">{sel.session.title} · {sel.session.tutor.name ?? "Tutor"}</dd>
              {sel.exercise && (
                <>
                  <dt className="text-ink-2 dark:text-gray-300">Exercise</dt>
                  <dd className="text-ink dark:text-gray-100">{sel.exercise.title}</dd>
                </>
              )}
              <dt className="text-ink-2 dark:text-gray-300">Asked</dt>
              <dd className="font-mono text-xs text-ink dark:text-gray-100">{when(sel.createdAt)}</dd>
              <dt className="text-ink-2 dark:text-gray-300">Response</dt>
              <dd className="text-ink dark:text-gray-100">{timings(sel)}</dd>
            </dl>
            <Link href={`${BASE}/${sel.id}`} className={textLink}>Open the full request and its timeline</Link>
          </>
        ) : (
          <p className="text-sm text-ink-2 dark:text-gray-300">Nothing selected.</p>
        )
      }
      panel={
        sel ? (
          <>
            <h2 className="text-base font-semibold text-ink dark:text-white">Next step</h2>
            {helpActions(sel.status, user.role).length > 0 ? (
              <HelpRequestActions key={sel.id} id={sel.id} actions={helpActions(sel.status, user.role)} canReply idPrefix={`queue-${sel.id}`} />
            ) : (
              <p className="text-sm text-ink-2 dark:text-gray-300">This request is closed.</p>
            )}
          </>
        ) : undefined
      }
    />
  );
}
