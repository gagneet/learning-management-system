// @featuretrace:list-toolkit — Session history: completed sessions with search, month filter, sort and pages (UX-2 pilot).
// Layer: frontend
// Data flow: searchParams → parseListParams(TUTOR_HISTORY_SPEC) → Session (this tutor, COMPLETED) → stretched-link cards
// Related: lib/list-specs.ts, components/list/ListToolbar.tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Calendar, Clock, Users, ArrowRight } from "lucide-react";
import { centreTimezone, zonedTimeToUtc } from "@/lib/academic/route-helpers";
import { escapeLike, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { TUTOR_HISTORY_SPEC } from "@/lib/list-specs";
import ListToolbar, { field, fieldLabel } from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";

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

  const [total, pastSessions] = await Promise.all([
    prisma.session.count({ where }),
    prisma.session.findMany({
      where,
      include: {
        studentEnrollments: {
          include: { student: { select: { id: true, name: true } }, course: { select: { title: true } } },
        },
      },
      orderBy: p.sort === "title" ? [{ title: p.dir }, { startTime: "desc" }] : [{ startTime: p.dir }],
      skip: p.skip,
      take: p.take,
    }),
  ]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <main className="container mx-auto flex-1 space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Session History</h1>
            <p className="text-gray-700 dark:text-gray-300">Your past completed teaching sessions</p>
          </div>
          <Link href="/dashboard/tutor/sessions" className="inline-flex min-h-11 items-center gap-1 font-semibold text-blue-700 underline dark:text-blue-300">
            View upcoming <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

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

        {pastSessions.length === 0 ? (
          <EmptyState filtered={filtered} clearHref={BASE} none="No session history yet — sessions appear here once they are completed." />
        ) : (
          <ul className="space-y-4">
            {pastSessions.map((s) => (
              <li
                key={s.id}
                className="relative rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md has-[.card-link:focus-visible]:ring-4 has-[.card-link:focus-visible]:ring-blue-500 dark:border-gray-700 dark:bg-gray-800"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-green-100 px-2 py-1 text-xs font-bold uppercase text-green-800 dark:bg-green-900 dark:text-green-200">Completed</span>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                      <Link href={`/dashboard/tutor/sessions/${s.id}`} className="card-link focus:outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']">
                        {s.title}
                      </Link>
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm text-gray-700 dark:text-gray-300">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4" aria-hidden="true" />
                      {s.startTime.toLocaleDateString("en-AU", { timeZone: tz, dateStyle: "medium" })}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      {s.startTime.toLocaleTimeString("en-AU", { timeZone: tz, hour: "2-digit", minute: "2-digit" })}
                      {s.endTime && ` – ${s.endTime.toLocaleTimeString("en-AU", { timeZone: tz, hour: "2-digit", minute: "2-digit" })}`}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Users className="h-4 w-4" aria-hidden="true" />
                      {s.studentEnrollments.length} students
                    </span>
                  </div>
                </div>

                {s.studentEnrollments.length > 0 && (
                  <div className="mt-4 border-t border-gray-100 pt-4 dark:border-gray-700">
                    <h3 className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">Students</h3>
                    <div className="relative z-10 flex flex-wrap gap-2">
                      {s.studentEnrollments.map((en) => (
                        <Link
                          key={en.id}
                          href={`/dashboard/tutor/students/${en.student.id}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 text-sm font-medium text-gray-800 hover:bg-gray-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                        >
                          {en.student.name}
                          <span className="text-xs text-gray-600 dark:text-gray-400">· {en.course?.title || "General"}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
      </main>
    </div>
  );
}
