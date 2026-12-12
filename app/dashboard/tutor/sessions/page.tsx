// @featuretrace:list-toolkit — Tutor sessions (template B): List | Calendar in the URL. List = upcoming cards with a seat bar,
//                            then past sessions with search, mode filter, sort and pages; Calendar = a month grid.
// Layer: frontend
// Data flow: searchParams → view/month + parseListParams(TUTOR_PAST_SESSIONS_SPEC) → Session (this tutor) → cards / table / month grid
// Related: lib/list-specs.ts, components/list/ListToolbar.tsx
//          components/tutoring/SessionListParts.tsx
//          lib/tutoring/session-views.ts (monthGrid, seatsLabel)
import { formatInZone } from "@/lib/academic/timezone";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { CalendarDays, ChevronLeft, ChevronRight, Video } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone, zonedParts, zonedTimeToUtc } from "@/lib/academic/route-helpers";
import { escapeLike, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { TUTOR_PAST_SESSIONS_SPEC } from "@/lib/list-specs";
import { monthGrid, monthParam, shiftMonth } from "@/lib/tutoring/session-views";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { Banner } from "@/components/ui/Banner";
import { SESSION_GONE } from "@/lib/tutoring/run-sheet";
import { secondaryButton } from "@/components/templates/FormPage";
import { Segmented } from "@/components/ui/Segmented";
import { ModeChip, SessionCard, StatusChip, sessionMinutes, type SessionRow } from "@/components/tutoring/SessionListParts";

const BASE = "/dashboard/tutor/sessions";
const H2 = "text-lg font-semibold text-ink dark:text-white";

const rowSelect = {
  id: true,
  title: true,
  status: true,
  sessionMode: true,
  physicalLocation: true,
  meetingLink: true,
  startTime: true,
  endTime: true,
  duration: true,
  maxStudents: true,
  _count: { select: { studentEnrollments: true } },
} satisfies Prisma.SessionSelect;
const toRow = ({ _count, ...s }: Prisma.SessionGetPayload<{ select: typeof rowSelect }>): SessionRow => ({ ...s, studentCount: _count.studentEnrollments });

export default async function TutorSessionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER") redirect("/dashboard");

  const sp = await searchParams;
  const view = sp.view === "calendar" ? "calendar" : "list";
  const timeZone = await centreTimezone(user.centerId);
  const now = new Date();

  const header = {
    eyebrow: "Sessions",
    title: "My Sessions",
    description: "Your upcoming and past tutoring sessions.",
    actions: (
      <Link href="/dashboard/tutor/planner" className={secondaryButton}>
        <CalendarDays className="h-4 w-4" aria-hidden="true" />
        Session Planner
      </Link>
    ),
  };
  const viewSwitch = (month?: string) => (
    <Segmented
      label="View"
      value={view}
      options={[
        { value: "list", label: "List", href: BASE },
        { value: "calendar", label: "Calendar", href: `${BASE}?view=calendar${month ? `&month=${month}` : ""}` },
      ]}
    />
  );

  if (view === "calendar") {
    const here = zonedParts(now, timeZone);
    const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(typeof sp.month === "string" ? sp.month : "");
    const year = m ? Number(m[1]) : here.year;
    const month = m ? Number(m[2]) - 1 : here.month;
    const from = zonedTimeToUtc(year, month, 1, 0, 0, timeZone);
    const to = zonedTimeToUtc(year, month + 1, 1, 0, 0, timeZone);
    const sessions = (
      await prisma.session.findMany({
        where: { tutorId: user.id, startTime: { gte: from, lt: to } },
        select: rowSelect,
        orderBy: { startTime: "asc" },
      })
    ).map(toRow);
    const grid = monthGrid(year, month, sessions, timeZone, now);
    const prev = shiftMonth(year, month, -1);
    const next = shiftMonth(year, month, 1);
    const monthHref = (y: number, mo: number) => `${BASE}?view=calendar&month=${monthParam(y, mo)}`;
    const time = (d: Date) => formatInZone(d, timeZone, "time");

    return (
      <ListPage
        {...header}
        toolbar={
          <div className="flex flex-wrap items-center gap-3">
            {viewSwitch(monthParam(year, month))}
            <nav aria-label="Month" className="ml-auto flex items-center gap-1">
              <Link href={monthHref(prev.year, prev.month)} className={`${secondaryButton} px-3`}>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Previous month</span>
              </Link>
              <h2 className="min-w-40 text-center text-base font-semibold text-ink dark:text-white" aria-live="polite">{grid.label}</h2>
              <Link href={monthHref(next.year, next.month)} className={`${secondaryButton} px-3`}>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Next month</span>
              </Link>
              <Link href={`${BASE}?view=calendar`} className={secondaryButton}>Today</Link>
            </nav>
          </div>
        }
      >
        <div className="relative overflow-x-auto rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800" tabIndex={0} role="region" aria-label="Scrollable content">
          <table className="w-full min-w-[760px] table-fixed border-collapse">
            <caption className="sr-only">Sessions in {grid.label}, Monday to Sunday</caption>
            <thead className="bg-[#F6F4EF] dark:bg-gray-900">
              <tr>
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <th key={d} scope="col" className={TH}>{d}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.weeks.map((week) => (
                <tr key={week[0].key} className="border-t border-line-soft dark:border-gray-700">
                  {week.map((day) => (
                    <td
                      key={day.key}
                      className={`h-28 border-l border-line-soft px-2 py-1.5 align-top first:border-l-0 dark:border-gray-700 ${day.inMonth ? "" : "bg-paper dark:bg-gray-900"}`}
                    >
                      <span
                        className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 font-mono text-xs ${
                          day.isToday ? "bg-[var(--role-ink,#1C2430)] text-white dark:bg-white dark:text-ink" : day.inMonth ? "text-ink-2 dark:text-gray-300" : "text-ink-3 dark:text-gray-400"
                        }`}
                      >
                        {day.day}
                        {day.isToday && <span className="sr-only"> (today)</span>}
                      </span>
                      <ul className="mt-1 flex flex-col gap-1">
                        {day.sessions.map((s) => (
                          <li key={s.id}>
                            <Link
                              href={`${BASE}/${s.id}`}
                              className={`block rounded-md border-l-[3px] bg-subtle px-1.5 py-1 text-[11px] leading-tight text-ink hover:bg-[var(--role-pill,#F3F1EC)] dark:bg-gray-700 dark:text-white ${
                                s.status === "LIVE" ? "border-[#C2362B]" : s.status === "CANCELLED" ? "border-line-hover line-through" : "border-[var(--role,#0E7C86)]"
                              }`}
                            >
                              <span className="font-mono">{time(s.startTime)}</span> {s.title}
                              <span className="block text-ink-2 dark:text-gray-300">
                                {s.studentCount} student{s.studentCount === 1 ? "" : "s"}
                                {s.status !== "SCHEDULED" && ` · ${s.status === "LIVE" ? "live" : s.status.toLowerCase()}`}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {sessions.length === 0 && <p className="text-sm text-ink-2 dark:text-gray-300">No sessions in {grid.label}.</p>}
      </ListPage>
    );
  }

  const p = parseListParams(sp, TUTOR_PAST_SESSIONS_SPEC);
  const { current, filtered, stateKey } = listState(p, TUTOR_PAST_SESSIONS_SPEC);
  const pastWhere: Prisma.SessionWhereInput = {
    tutorId: user.id,
    startTime: { lt: now },
    ...(p.filters.mode && { sessionMode: p.filters.mode as Prisma.SessionWhereInput["sessionMode"] }),
    ...(p.q && { title: { contains: escapeLike(p.q), mode: "insensitive" } }),
  };

  const [upcoming, past, pastTotal] = await Promise.all([
    prisma.session.findMany({ where: { tutorId: user.id, startTime: { gte: now } }, select: rowSelect, orderBy: { startTime: "asc" } }),
    prisma.session.findMany({
      where: pastWhere,
      select: { ...rowSelect, videoRoomId: true, attendanceRecords: { select: { status: true } } },
      orderBy: p.sort === "title" ? [{ title: p.dir }, { startTime: "desc" }] : [{ startTime: p.dir }],
      skip: p.skip,
      take: p.take,
    }),
    prisma.session.count({ where: pastWhere }),
  ]);
  const day = (d: Date) => formatInZone(d, timeZone, "dateTime");

  return (
    <ListPage {...header} toolbar={viewSwitch()}>
      {sp.gone === "1" && <Banner tone="info" testId="session-gone">{SESSION_GONE}</Banner>}
      <section aria-labelledby="upcoming-sessions" className="flex flex-col gap-3">
        <h2 id="upcoming-sessions" className={H2}>Upcoming Sessions</h2>
        {upcoming.length === 0 ? (
          <EmptyState filtered={false} clearHref={BASE} none="No upcoming sessions scheduled." />
        ) : (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {upcoming.map((s) => (
              <li key={s.id}>
                <SessionCard s={toRow(s)} timeZone={timeZone} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="past-sessions" className="flex flex-col gap-3">
        <h2 id="past-sessions" className={H2}>Past Sessions</h2>
        <ListToolbar
          id="past"
          label="Past sessions"
          searchLabel="Search session title"
          stateKey={stateKey}
          clearHref={BASE}
          filtered={filtered}
          total={pastTotal}
          noun={["past session", "past sessions"]}
          selects={[
            { name: "mode", label: "Mode", value: p.filters.mode, any: "Any", options: [["ONLINE", "Online"], ["PHYSICAL", "In person"], ["HYBRID", "Hybrid"]] },
            { name: "sort", label: "Sort by", value: p.sort, options: [["date", "Date"], ["title", "Title"]] },
            { name: "dir", label: "Order", value: p.dir, options: [["desc", "Newest / Z–A first"], ["asc", "Oldest / A–Z first"]] },
          ]}
        />
        {past.length === 0 ? (
          <EmptyState filtered={filtered} clearHref={BASE} none="No past sessions yet." />
        ) : (
          <DataTable caption="Past sessions" minWidth={720}>
            <thead>
              <tr>
                <th scope="col" className={TH}>Session</th>
                <th scope="col" className={TH}>When</th>
                <th scope="col" className={TH}>Mode</th>
                <th scope="col" className={TH}>Attendance</th>
                <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {past.map((s) => {
                const present = s.attendanceRecords.filter((a) => a.status === "PRESENT").length;
                const marked = s.attendanceRecords.length;
                const mins = sessionMinutes(s);
                return (
                  <tr key={s.id}>
                    <td className={TD}>
                      <Link href={`${BASE}/${s.id}`} className="inline-flex min-h-11 items-center font-medium text-ink underline-offset-4 hover:underline dark:text-white">
                        {s.title}
                      </Link>
                      <div className="flex items-center gap-2"><StatusChip status={s.status} /></div>
                    </td>
                    <td className={`${TD} whitespace-nowrap font-mono text-xs`}>
                      {day(s.startTime)}
                      {mins ? <span className="block text-ink-2 dark:text-gray-300">{mins} min</span> : null}
                    </td>
                    <td className={TD}><ModeChip mode={s.sessionMode} physicalLocation={s.physicalLocation} /></td>
                    <td className={TD}>
                      {marked === 0 ? (
                        <span className="text-ink-2 dark:text-gray-300">Not marked</span>
                      ) : (
                        <>
                          <span className="font-mono">{present}/{marked}</span> present
                          <span className="block text-xs text-ink-2 dark:text-gray-300">{Math.round((present / marked) * 100)}% attendance</span>
                        </>
                      )}
                    </td>
                    <td className={`${TD} text-right`}>
                      {s.videoRoomId && (
                        <Link href={`${BASE}/${s.id}/video`} className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-[var(--role-ink,#0E6E78)] underline underline-offset-4 dark:text-blue-300">
                          <Video className="h-4 w-4" aria-hidden="true" />
                          Video<span className="sr-only">: {s.title}</span>
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </DataTable>
        )}
        <Pager base={BASE} current={current} page={p.page} total={pastTotal} pageSize={p.take} />
      </section>
    </ListPage>
  );
}
