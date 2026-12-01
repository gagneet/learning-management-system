// @featuretrace:list-toolkit — Tutor sessions: upcoming list, and past sessions with search, mode filter, sort and pages (UX-2 pilot).
// Layer: frontend
// Data flow: searchParams → parseListParams(TUTOR_PAST_SESSIONS_SPEC) → Session (this tutor, started) → stretched-link cards
// Related: lib/list-specs.ts, components/list/ListToolbar.tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { escapeLike, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { TUTOR_PAST_SESSIONS_SPEC } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";

const BASE = "/dashboard/tutor/sessions";

export default async function TutorSessionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (user.role !== "TEACHER") {
    redirect("/dashboard");
  }

  const now = new Date();
  const p = parseListParams(await searchParams, TUTOR_PAST_SESSIONS_SPEC);
  const { current, filtered, stateKey } = listState(p, TUTOR_PAST_SESSIONS_SPEC);
  const pastWhere: Prisma.SessionWhereInput = {
    tutorId: user.id,
    startTime: { lt: now },
    ...(p.filters.mode && { sessionMode: p.filters.mode as Prisma.SessionWhereInput["sessionMode"] }),
    ...(p.q && { title: { contains: escapeLike(p.q), mode: "insensitive" } }),
  };

  // Fetch tutor's sessions
  const [upcomingSessions, pastSessions, pastTotal] = await Promise.all([
    prisma.session.findMany({
      where: {
        tutorId: user.id,
        startTime: { gte: now },
      },
      include: {
        studentEnrollments: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
              },
            },
            course: { select: { title: true } },
            lesson: { select: { title: true } },
          },
        },
        attendanceRecords: {
          include: {
            student: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: { startTime: "asc" },
    }),
    prisma.session.findMany({
      where: pastWhere,
      include: {
        studentEnrollments: {
          include: {
            course: { select: { title: true } },
            lesson: { select: { title: true } },
          },
        },
        attendanceRecords: true,
      },
      orderBy: p.sort === "title" ? [{ title: p.dir }, { startTime: "desc" }] : [{ startTime: p.dir }],
      skip: p.skip,
      take: p.take,
    }),
    prisma.session.count({ where: pastWhere }),
  ]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">My Sessions</h1>
              <p className="text-gray-600 dark:text-gray-400">
                Manage your upcoming and past live sessions
              </p>
            </div>
            <Link
              href="/dashboard/tutor/planner"
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              📅 Session Planner
            </Link>
          </div>
        </div>

        {/* Upcoming Sessions */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
            Upcoming Sessions
          </h2>

          {upcomingSessions.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📅</div>
              <p className="text-gray-500 dark:text-gray-400 text-lg">
                No upcoming sessions scheduled
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingSessions.map((s) => (
                <div
                  key={s.id}
                  className="relative has-[.card-link:focus-visible]:ring-4 has-[.card-link:focus-visible]:ring-blue-500 border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span
                          className={`px-3 py-1 text-xs rounded-full ${
                            s.status === "LIVE"
                              ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                              : s.status === "SCHEDULED"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                              : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                          }`}
                        >
                          {s.status}
                        </span>
                        {s.status === "LIVE" && (
                          <span className="text-red-600 dark:text-red-400 animate-pulse">
                            ● Live Now
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                        <Link href={`/dashboard/tutor/sessions/${s.id}`} className="card-link focus:outline-none after:absolute after:inset-0 after:rounded-lg after:content-['']">{s.title}</Link>
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                        {s.studentEnrollments.length > 0 ? `${s.studentEnrollments.length} student(s) enrolled` : 'No enrollments yet'}
                      </p>
                      <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400">
                        <span>📅 {new Date(s.startTime).toLocaleDateString()}</span>
                        <span>
                          🕐 {new Date(s.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span>⏱️ {s.duration || (s.endTime ? Math.round((new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / (1000 * 60)) : 60)} minutes</span>
                        <span>👥 {s.attendanceRecords.length} attendees</span>

                        {s.sessionMode === "PHYSICAL" && s.physicalLocation && (
                          <span>📍 {s.physicalLocation}</span>
                        )}
                      </div>
                    </div>
                    <div className="relative z-10 flex gap-2 flex-wrap">
                      {(s.sessionMode === "ONLINE" || s.sessionMode === "HYBRID") ? (
                        <Link
                          href={`/dashboard/tutor/sessions/${s.id}/video`}
                          className={`inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-lg font-medium transition-colors ${
                            s.status === "LIVE"
                              ? "bg-purple-600 text-white hover:bg-purple-700 animate-pulse"
                              : "bg-purple-600 text-white hover:bg-purple-700"
                          }`}
                        >
                          {s.status === "LIVE" ? "📹 Live Video" : "📹 Start Video"}
                        </Link>
                      ) : (
                        <Link
                          href={`/dashboard/tutor/sessions/${s.id}/live`}
                          className={`inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-lg font-medium transition-colors ${
                            s.status === "LIVE"
                              ? "bg-green-600 text-white hover:bg-green-700 animate-pulse"
                              : "bg-blue-600 text-white hover:bg-blue-700"
                          }`}
                        >
                          {s.status === "LIVE" ? "🎯 Dashboard" : "▶ Go Live"}
                        </Link>
                      )}
                      {s.sessionMode === "ONLINE" && s.meetingLink && (
                        <a
                          href={s.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center justify-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                        >
                          Meeting Link
                        </a>
                      )}
                    </div>
                  </div>
                  {s.description && (
                    <p className="mt-3 text-gray-600 dark:text-gray-400 text-sm">
                      {s.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Past Sessions */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <h2 id="past-sessions" className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Past Sessions</h2>

          <div className="mb-4 space-y-3">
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
          </div>

          {pastSessions.length === 0 ? (
            <EmptyState filtered={filtered} clearHref={BASE} none="No past sessions yet." />
          ) : (
            <div className="space-y-4">
              {pastSessions.map((s) => {
                const attendanceRate = s.attendanceRecords.length > 0
                  ? (s.attendanceRecords.filter(a => a.status === "PRESENT").length / s.attendanceRecords.length) * 100
                  : 0;

                return (
                  <div
                    key={s.id}
                    className="relative has-[.card-link:focus-visible]:ring-4 has-[.card-link:focus-visible]:ring-blue-500 border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                          <Link href={`/dashboard/tutor/sessions/${s.id}`} className="card-link focus:outline-none after:absolute after:inset-0 after:rounded-lg after:content-['']">{s.title}</Link>
                        </h3>
                        <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                          {s.studentEnrollments.length > 0 ? `${s.studentEnrollments.length} student(s) enrolled` : 'No enrollments'}
                        </p>
                        <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400">
                          <span>📅 {new Date(s.startTime).toLocaleDateString()}</span>
                          <span>
                            🕐 {new Date(s.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                          <span>
                            👥 {s.attendanceRecords.filter(a => a.status === "PRESENT").length}/{s.attendanceRecords.length} present
                          </span>
                          <span>📊 {Math.round(attendanceRate)}% attendance</span>
                        </div>
                      </div>
                      <div className="relative z-10 flex gap-2 flex-wrap">
                        {s.videoRoomId && (
                          <Link
                            href={`/dashboard/tutor/sessions/${s.id}/video`}
                            className="inline-flex min-h-11 items-center justify-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                          >
                            📹 Video
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-4">
            <Pager base={BASE} current={current} page={p.page} total={pastTotal} pageSize={p.take} />
          </div>
        </div>
      </main>
    </div>
  );
}
