// @featuretrace:help-queue — The one help queue (template D), for tutors and centre leaders: open requests, longest wait first |
// the request | steps, reply and timeline. Leaders (AUD-simplify-8) see the whole centre, response times and two KPI tiles.
// Layer: frontend
// Data flow: searchParams → parseListParams(HELP_LIST_SPEC) → helpInboxWhere/OrderBy (tutor: own sessions; leaders: centre;
//            centre-scoped) → rows; selected id (or the longest wait) → loadHelpRequest → canReadStudentRecord →
//            helpTimeline / helpActions → HelpRequestActions
// Related: app/dashboard/tutor/help/page.tsx
//          app/dashboard/tutor/help/[id]/page.tsx
//          app/dashboard/supervisor/help/page.tsx
//          app/dashboard/supervisor/help/[id]/page.tsx
//          components/help/HelpQueueRow.tsx
//          lib/help-inbox.ts, lib/help-detail.ts, lib/help-requests.ts
// Tests: tests/help-inbox.spec.ts, tests/help-requests.spec.ts, tests/api/help-queue.test.ts, tests/api/help-queue-leaders.test.ts
import { dayKeyInZone, formatInZone } from "@/lib/academic/timezone";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { MonitorPlay } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PageCrumb from "@/components/navigation/PageCrumb";
import { QueueLayout } from "@/components/templates";
import { centreTimezone, dayRangeInZone } from "@/lib/academic/route-helpers";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import ListToolbar, { field, fieldLabel, textLink } from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { canRunConsole } from "@/lib/tutoring/console";
import { HELP_GONE, HELP_STAFF_ROLES, HELP_STATUS_LABEL, helpActions, helpDealtWith, helpTimeline } from "@/lib/help-requests";
import { Banner } from "@/components/ui/Banner";
import { HELP_LIST_SPEC, HELP_PRIORITIES, formatDuration, helpInboxOrderBy, helpInboxWhere, median, responseTimes } from "@/lib/help-inbox";
import { canReadStudentRecord } from "@/lib/tutor-student-access";
import { loadHelpRequest } from "@/lib/help-detail";
import HelpRequestActions from "./HelpRequestActions";
import HelpQueueRow from "./HelpQueueRow";

const STATUS_OPTIONS = [["open", "Open"], ["all", "All"], ...Object.entries(HELP_STATUS_LABEL)] as const;
const sub = "font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400";

export default async function HelpQueue({
  basePath, allowedRoles, searchParams, selectedId,
}: { basePath: string; allowedRoles: Role[]; searchParams: SearchParams; selectedId?: string }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!allowedRoles.includes(user.role as Role)) redirect("/dashboard");

  const tz = await centreTimezone(user.centerId);
  const p = parseListParams(searchParams, HELP_LIST_SPEC);
  const where = helpInboxWhere(user, p, tz);
  const now = new Date();
  // Tutors work their own sessions' requests; leaders (the only other roles let in) watch the whole centre.
  const centreView = user.role !== "TEACHER";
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

  // The detail: the request in the URL, or the one waiting longest. NOT-10: a request that is gone (an old notification's
  // link) or another centre's opens the list instead, the same for both, so ids aren't confirmable.
  const shownId = selectedId ?? rows[0]?.id ?? null;
  const loaded = shownId ? await loadHelpRequest(shownId) : null;
  const allowed = !!loaded && (await canReadStudentRecord(user, loaded.req));
  if (selectedId && !allowed) redirect(`${basePath}?gone=1`);
  const detail = allowed ? loaded : null;

  const medianAck = median(ackedToday.map((r) => (r.acknowledgedAt ?? r.createdAt).getTime() - r.createdAt.getTime()));
  const todayIso = dayKeyInZone(now, tz);
  const kpis = centreView && (
    <ul className="flex flex-wrap gap-3 text-[13px]">
      <li>
        <Link href={basePath} className="flex min-h-11 flex-col justify-center rounded-[10px] border border-[#F4C7C2] bg-[#FDECEA] px-3 py-1.5 text-[#9B2A20] hover:border-[#C2362B] dark:border-red-800 dark:bg-red-950/40 dark:text-red-100">
          <span className="text-xl font-semibold leading-tight">{openCount}</span>
          <span>Open now</span>
        </Link>
      </li>
      <li>
        <Link href={`${basePath}?status=all&from=${todayIso}&to=${todayIso}`} className="flex min-h-11 flex-col justify-center rounded-[10px] border border-line bg-white px-3 py-1.5 text-ink-2 hover:border-line-hover dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200">
          <span className="text-xl font-semibold leading-tight text-ink dark:text-white">{medianAck === null ? "—" : formatDuration(medianAck)}</span>
          <span>Median time to acknowledge today</span>
        </Link>
      </li>
    </ul>
  );

  const header = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-5">
        <div className="min-w-0 flex-1">
          {centreView && <p className="font-mono text-xs uppercase tracking-[0.04em] text-ink-3 dark:text-gray-400">Centre</p>}
          <h1 className="text-[22px] font-semibold text-ink dark:text-white">Help requests</h1>
          <p className="text-[13px] text-ink-2 dark:text-gray-300">
            {centreView ? "Every help request in the centre." : "Help requests from your sessions."} Open ones first, longest wait at the top.
          </p>
        </div>
        {kpis}
      </div>
      {!selectedId && searchParams.gone === "1" && <Banner tone="info" testId="help-gone">{HELP_GONE}</Banner>}
      <div className="flex flex-col gap-2 [&>form]:border-0 [&>form]:bg-transparent [&>form]:p-0 dark:[&>form]:bg-transparent">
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
      </div>
    </div>
  );

  const list =
    total === 0 ? (
      <div className="p-4">
        <EmptyState
          filtered={filtered}
          clearHref={basePath}
          none="All clear — nobody is waiting for help."
          noneAction={<Link href={`${basePath}?status=RESOLVED&sort=created&dir=desc`} className={textLink}>See helped requests</Link>}
        />
      </div>
    ) : (
      <>
        <ul>
          {rows.map((r) => (
            <li key={r.id}>
              <HelpQueueRow r={r} href={`${basePath}/${r.id}`} selected={r.id === detail?.req.id} now={now} tz={tz} times={centreView ? responseTimes(r) : undefined} />
            </li>
          ))}
        </ul>
        <div className="px-4 py-3">
          <Pager base={basePath} current={current} page={p.page} total={total} pageSize={p.take} />
        </div>
      </>
    );

  if (!detail) {
    return (
      <>
        <PageCrumb label="Help requests" />
        <QueueLayout header={header} listLabel="Help queue" list={list} preview={<p className="text-sm text-ink-2 dark:text-gray-300">Nothing to show. When a student asks for help it appears here.</p>} />
      </>
    );
  }

  const { req, events } = detail;
  const steps = helpTimeline(req, events);
  const staff = HELP_STAFF_ROLES.includes(user.role);
  const consoleHref = staff && req.enrollmentId && canRunConsole(user, req.session) ? `/dashboard/tutor/sessions/${req.session.id}/live?focus=${req.enrollmentId}` : null;
  const when = (d: Date) => formatInZone(d, tz, "dateTime");
  const dealtWith = helpDealtWith(req.status, steps, tz);

  const preview = (
    <>
      {dealtWith && <Banner tone="success" testId="help-dealt-with">{dealtWith}</Banner>}
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex-1 text-lg font-semibold text-ink dark:text-white">{req.student.name} asked for help</h2>
        <span className="rounded-full bg-[var(--role-pill,#F3F1EC)] px-2.5 py-0.5 text-xs font-semibold text-[var(--role-ink,#1C2430)] dark:bg-gray-700 dark:text-white">{HELP_STATUS_LABEL[req.status]}</span>
      </div>
      <div className="rounded-[14px] border border-line bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
        <p className="whitespace-pre-wrap font-read text-lg leading-relaxed text-ink dark:text-gray-100">
          {req.message || <span className="text-ink-2 dark:text-gray-300">No message — just asked for help.</span>}
        </p>
      </div>
      {req.responseText && (
        <div className="rounded-[14px] border border-[#C9D8F0] bg-[#EAF0FA] p-4 dark:border-blue-800 dark:bg-blue-950/40">
          <p className={sub}>Reply</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-ink dark:text-gray-100">{req.responseText}</p>
        </div>
      )}
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 [overflow-wrap:anywhere] gap-y-1.5 text-[13px]">
        <dt className="text-ink-2 dark:text-gray-300">Session</dt>
        <dd className="text-ink dark:text-white">{req.session.title}{centreView && ` · ${req.session.tutor.name}`}</dd>
        <dt className="text-ink-2 dark:text-gray-300">Started</dt>
        <dd className="text-ink dark:text-white">{when(req.session.startTime)}</dd>
        {req.exercise && (
          <>
            <dt className="text-ink-2 dark:text-gray-300">Exercise</dt>
            <dd className="text-ink dark:text-white">{req.exercise.title}</dd>
          </>
        )}
        <dt className="text-ink-2 dark:text-gray-300">Priority</dt>
        <dd className="text-ink dark:text-white">{req.priority.toLowerCase()}</dd>
      </dl>
    </>
  );

  const panel = (
    <>
      <h2 className="text-base font-semibold text-ink dark:text-white">What you can do</h2>
      {consoleHref && (
        <Link href={consoleHref} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-line-hover bg-white px-4 text-sm font-semibold text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-900 dark:text-white">
          <MonitorPlay className="h-4 w-4" aria-hidden="true" />
          Open in console
        </Link>
      )}
      <HelpRequestActions id={req.id} actions={helpActions(req.status, user.role)} canReply={staff} />
      <div className="border-t border-line-soft pt-4 dark:border-gray-700">
        <h2 id="timeline" className="mb-3 text-base font-semibold text-ink dark:text-white">Timeline</h2>
        <ol aria-labelledby="timeline" className="relative flex flex-col gap-3 border-l-2 border-line-soft pl-4 dark:border-gray-700">
          {steps.map((s) => (
            <li key={s.status} className="relative text-[13px]">
              <span className={`absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-white dark:border-gray-800 ${s.at ? "bg-role-tutor" : "bg-line"}`} aria-hidden="true" />
              <span className={`block font-semibold ${s.at ? "text-ink dark:text-white" : "text-ink-2 dark:text-gray-300"}`}>{s.status === "PENDING" ? "Asked for help" : HELP_STATUS_LABEL[s.status]}</span>
              <span className="block text-ink-2 dark:text-gray-300">
                {s.at ? (
                  <>
                    <time dateTime={s.at.toISOString()}>{when(s.at)}</time>
                    {s.by && ` · ${s.by}`}
                  </>
                ) : (
                  "Not yet"
                )}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </>
  );

  return (
    <>
      <PageCrumb label={selectedId ? `Help: ${req.student.name}` : "Help requests"} />
      <QueueLayout header={header} listLabel="Help queue" list={list} preview={preview} panel={panel} />
    </>
  );
}
