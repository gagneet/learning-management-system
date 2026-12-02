// @featuretrace:list-toolkit — Session history (template B): completed sessions with search, month filter, sort and pages;
//                            each row shows its students, attendance and how many notes were written.
// Layer: frontend
// Data flow: searchParams → parseListParams(TUTOR_HISTORY_SPEC) → Session (this tutor, COMPLETED) + attendance + note counts → table
// Related: lib/list-specs.ts, components/list/ListToolbar.tsx, components/templates/ListPage.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { ArrowRight } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone, zonedTimeToUtc } from "@/lib/academic/route-helpers";
import { escapeLike, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { TUTOR_HISTORY_SPEC } from "@/lib/list-specs";
import ListToolbar, { field, fieldLabel } from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { secondaryButton } from "@/components/templates/FormPage";
import { ModeChip } from "@/components/tutoring/SessionListParts";

const BASE = "/dashboard/tutor/history";

export default async function SessionHistoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER" && user.role !== "CENTER_ADMIN" && user.role !== "CENTER_SUPERVISOR") redirect("/dashboard");

  const p = parseListParams(await searchParams, TUTOR_HISTORY_SPEC);
  const { current, filtered, stateKey } = listState(p, TUTOR_HISTORY_SPEC);
  const tz = await centreTimezone(user.centerId);
  const month = p.filters.month?.split("-").map(Number);
  const where: Prisma.SessionWhereInput = {
    tutorId: user.id,
    status: "COMPLETED",
    ...(p.q && { title: { contains: escapeLike(p.q), mode: "insensitive" } }),
    ...(month && {
      startTime: { gte: zonedTimeToUtc(month[0], month[1] - 1, 1, 0, 0, tz), lt: zonedTimeToUtc(month[0], month[1], 1, 0, 0, tz) },
    }),
  };

  const [total, sessions] = await Promise.all([
    prisma.session.count({ where }),
    prisma.session.findMany({
      where,
      select: {
        id: true,
        title: true,
        startTime: true,
        endTime: true,
        sessionMode: true,
        physicalLocation: true,
        studentEnrollments: {
          select: {
            id: true,
            student: { select: { id: true, name: true } },
            _count: { select: { tutorNotes: true } },
          },
          orderBy: { student: { name: "asc" } },
        },
        attendanceRecords: { select: { status: true } },
      },
      orderBy: p.sort === "title" ? [{ title: p.dir }, { startTime: "desc" }] : [{ startTime: p.dir }],
      skip: p.skip,
      take: p.take,
    }),
  ]);
  const time = (d: Date) => d.toLocaleTimeString("en-AU", { timeZone: tz, hour: "numeric", minute: "2-digit" });

  return (
    <ListPage
      eyebrow="Sessions"
      title="Session History"
      description="Your completed teaching sessions, with attendance and the notes you wrote."
      actions={
        <Link href="/dashboard/tutor/sessions" className={secondaryButton}>
          Upcoming sessions <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      }
      toolbar={
        <ListToolbar
          id="history"
          label="Session history"
          searchLabel="Search session title"
          stateKey={stateKey}
          clearHref={BASE}
          filtered={filtered}
          total={total}
          noun={["session", "sessions"]}
          selects={[
            { name: "sort", label: "Sort by", value: p.sort, options: [["date", "Date"], ["title", "Title"]] },
            { name: "dir", label: "Order", value: p.dir, options: [["desc", "Newest / Z–A first"], ["asc", "Oldest / A–Z first"]] },
          ]}
        >
          <div>
            <label htmlFor="history-month" className={fieldLabel}>Month</label>
            <input id="history-month" type="month" name="month" defaultValue={p.filters.month} className={field} />
          </div>
        </ListToolbar>
      }
      pager={<Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      {sessions.length === 0 ? (
        <EmptyState filtered={filtered} clearHref={BASE} none="No session history yet. Sessions appear here once they are completed." />
      ) : (
        <DataTable caption="Completed sessions. Column headers with links sort the table." minWidth={760}>
          <thead>
            <tr>
              <SortHeader label="Session" sortKey="title" sort={p.sort} dir={p.dir} base={BASE} current={current} className={TH} />
              <SortHeader label="Date" sortKey="date" sort={p.sort} dir={p.dir} base={BASE} current={current} defaultDir="desc" className={TH} />
              <th scope="col" className={TH}>Students</th>
              <th scope="col" className={TH}>Attendance</th>
              <th scope="col" className={TH}>Notes</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => {
              const present = s.attendanceRecords.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
              const marked = s.attendanceRecords.length;
              const notes = s.studentEnrollments.reduce((n, e) => n + e._count.tutorNotes, 0);
              return (
                <tr key={s.id}>
                  <td className={TD}>
                    <Link href={`/dashboard/tutor/sessions/${s.id}`} className="inline-flex min-h-11 items-center font-medium text-ink underline-offset-4 hover:underline dark:text-white">
                      {s.title}
                    </Link>
                    <ModeChip mode={s.sessionMode} physicalLocation={s.physicalLocation} />
                  </td>
                  <td className={`${TD} whitespace-nowrap font-mono text-xs`}>
                    {s.startTime.toLocaleDateString("en-AU", { timeZone: tz, dateStyle: "medium" })}
                    <span className="block text-ink-2 dark:text-gray-300">
                      {time(s.startTime)}{s.endTime && ` – ${time(s.endTime)}`}
                    </span>
                  </td>
                  <td className={TD}>
                    {s.studentEnrollments.length === 0 ? (
                      <span className="text-ink-2 dark:text-gray-300">None</span>
                    ) : (
                      <ul className="flex flex-wrap gap-x-2">
                        {s.studentEnrollments.map((e) => (
                          <li key={e.id}>
                            <Link
                              href={`/dashboard/tutor/students/${e.student.id}`}
                              className="inline-flex min-h-11 items-center text-[13px] text-[var(--role-ink,#0E6E78)] underline underline-offset-4 dark:text-blue-300"
                            >
                              {e.student.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <td className={TD}>
                    {marked === 0 ? (
                      <span className="text-ink-2 dark:text-gray-300">Not marked</span>
                    ) : (
                      <>
                        <span className="font-mono">{present}/{marked}</span> attended
                      </>
                    )}
                  </td>
                  <td className={`${TD} font-mono`}>
                    {notes}
                    <span className="sr-only"> note{notes === 1 ? "" : "s"}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
    </ListPage>
  );
}
