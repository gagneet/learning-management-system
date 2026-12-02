// @featuretrace:list-toolkit — Tutor catch-ups: tiles link to filtered lists; search student/session, sort, pages (UX-7a).
// Layer: frontend
// Data flow: searchParams → parseListParams(TUTOR_CATCHUPS_SPEC) → tutorCatchupsWhere (own sessions) → table
// Related: lib/list-specs.ts, components/list/*, app/dashboard/tutor/catchups/[id]/page.tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { TUTOR_CATCHUPS_SPEC, tutorCatchupsWhere } from "@/lib/list-specs";
import { StatTile } from "@/components/ui/Card";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";

const BASE = "/dashboard/tutor/catchups";
const th = "px-6 py-1 text-left text-xs font-medium uppercase text-gray-700 dark:text-gray-300";

export default async function TutorCatchupsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER") redirect("/dashboard");

  const now = new Date();
  const tz = await centreTimezone(user.centerId);
  const p = parseListParams(await searchParams, TUTOR_CATCHUPS_SPEC);
  const { current, filtered, stateKey } = listState(p, TUTOR_CATCHUPS_SPEC);
  const where = tutorCatchupsWhere(user.id, p, now);
  const countFor = (status: string) =>
    prisma.catchUpPackage.count({ where: tutorCatchupsWhere(user.id, parseListParams({ status }, TUTOR_CATCHUPS_SPEC), now) });

  const [total, catchups, open, overdue, completed] = await Promise.all([
    prisma.catchUpPackage.count({ where }),
    prisma.catchUpPackage.findMany({
      where,
      include: {
        student: { select: { id: true, name: true } },
        session: { select: { id: true, title: true, startTime: true } },
      },
      orderBy: p.sort === "student" ? [{ student: { name: p.dir } }, { dueDate: "asc" }] : [{ dueDate: p.dir }],
      skip: p.skip,
      take: p.take,
    }),
    countFor("open"),
    countFor("overdue"),
    countFor("COMPLETED"),
  ]);
  const day = (d: Date) => d.toLocaleDateString("en-AU", { timeZone: tz, dateStyle: "medium" });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <main className="container mx-auto px-4 py-8 flex-1">
        <div className="max-w-6xl mx-auto space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Student Catch-Ups</h1>
            <p className="text-gray-700 dark:text-gray-300 mt-2">Manage and monitor catch-up progress for absent students.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatTile href={`${BASE}?status=open`} value={open} label="Pending" className="border-l-4 border-l-orange-500" />
            <StatTile href={`${BASE}?status=overdue`} value={overdue} label="Overdue" className="border-l-4 border-l-red-500" valueClassName="text-red-700 dark:text-red-300" />
            <StatTile href={`${BASE}?status=COMPLETED`} value={completed} label="Completed" className="border-l-4 border-l-green-500" />
          </div>

          <ListToolbar
            id="catchups"
            label="Catch-ups"
            searchLabel="Search student or session"
            stateKey={stateKey}
            clearHref={BASE}
            filtered={filtered}
            total={total}
            noun={["catch-up", "catch-ups"]}
            selects={[{ name: "status", label: "Status", value: p.filters.status, any: "All", options: [["open", "Pending"], ["overdue", "Overdue"], ["COMPLETED", "Completed"]] }]}
          >
            {current.sort && <input type="hidden" name="sort" value={current.sort} />}
            {current.dir && <input type="hidden" name="dir" value={current.dir} />}
          </ListToolbar>

          {catchups.length === 0 ? (
            <EmptyState filtered={filtered} clearHref={BASE} none="No catch-up packages yet — they appear when a student misses a session." />
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
              <table className="w-full">
                <caption className="sr-only">Catch-up packages. Column headers with links sort the table.</caption>
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <SortHeader label="Student" sortKey="student" sort={p.sort} dir={p.dir} base={BASE} current={current} className={th} />
                    <th scope="col" className={`${th} py-3`}>Session</th>
                    <SortHeader label="Due date" sortKey="due" sort={p.sort} dir={p.dir} base={BASE} current={current} className={th} />
                    <th scope="col" className={`${th} py-3`}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {catchups.map((cp) => {
                    const late = cp.status !== "COMPLETED" && (cp.status === "OVERDUE" || cp.dueDate < now);
                    return (
                      <tr key={cp.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Link href={`${BASE}/${cp.id}`} className="inline-flex min-h-11 items-center font-medium text-blue-700 underline dark:text-blue-300">
                            {cp.student.name}
                          </Link>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900 dark:text-white">{cp.session.title}</div>
                          <div className="text-xs text-gray-700 dark:text-gray-300">Missed: {day(cp.session.startTime)}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{day(cp.dueDate)}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-bold rounded-full ${
                            cp.status === "COMPLETED" ? "bg-green-100 text-green-900" : late ? "bg-red-100 text-red-900" : "bg-orange-100 text-orange-900"
                          }`}>
                            {cp.status === "COMPLETED" ? "Completed" : late ? "Overdue" : cp.status === "IN_PROGRESS" ? "In progress" : "Pending"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
        </div>
      </main>
    </div>
  );
}
