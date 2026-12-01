"use client";
// @featuretrace:help-request — My Day lists open help requests, longest wait first; each card opens its detail page.
// Layer: frontend
// Related: lib/academic/tutor-actions.ts, components/help/HelpRequestDetailPage.tsx

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { getTutorMyDayData } from "@/lib/academic/tutor-actions";
import LinkCard from "@/components/ui/LinkCard";

/** Dates arrive as Date from the server render and as ISO strings from the 60 s refresh; read them via `new Date()`. */
type MyDayData = Awaited<ReturnType<typeof getTutorMyDayData>>;

/** A row of /api/v1/lesson-marking-queue (only the fields shown here). */
interface SubmittedLesson {
  id: string;
  lesson?: { lessonNumber?: number; subject?: string; title?: string } | null;
  student?: { name?: string | null } | null;
}

interface MyDayClientProps {
  initialData: MyDayData | null;
  tutorName: string;
}

export function MyDayClient({ initialData, tutorName }: MyDayClientProps) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [submittedLessons, setSubmittedLessons] = useState<SubmittedLesson[]>([]);

  // Fetch submitted lessons awaiting marking on mount
  useEffect(() => {
    fetch("/api/v1/lesson-marking-queue")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.data && setSubmittedLessons(d.data.slice(0, 5)));
  }, []);

  // Refresh data every 60 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/academic/tutor/my-day");
        if (res.ok) {
          const newData = await res.json();
          setData(newData);
        }
      } catch (error) {
        console.error("Failed to refresh dashboard:", error);
      }
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  if (!data) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-500 dark:text-gray-400">Loading your day...</div>
      </div>
    );
  }

  const { todaySessions, helpRequests, pendingMarking, studentsNeedingAttention, stats } = data;

  const formatTime = (date: Date | string) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getTimeUntil = (date: Date | string) => {
    const now = new Date();
    const target = new Date(date);
    const diff = target.getTime() - now.getTime();
    const minutes = Math.floor(diff / 60000);

    if (minutes < 0) return "Started";
    if (minutes === 0) return "Starting now!";
    if (minutes < 60) return `in ${minutes}min`;
    const hours = Math.floor(minutes / 60);
    return `in ${hours}h ${minutes % 60}m`;
  };

  const getSessionStatusColor = (startTime: Date | string) => {
    const now = new Date();
    const start = new Date(startTime);
    const diff = start.getTime() - now.getTime();
    const minutes = Math.floor(diff / 60000);

    if (minutes < 0) return "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200";
    if (minutes <= 15) return "bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200";
    return "bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-lg shadow-lg p-6 text-white">
        <h1 className="text-3xl font-bold mb-2">Good day, {tutorName}! ☀️</h1>
        <p className="text-blue-100">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      {/* Quick Stats — each tile leads to its list */}
      <section aria-label="Today at a glance" className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Tile href="#todays-sessions" icon="📅" value={stats.sessionsToday} label="Sessions Today" tone="text-blue-600 dark:text-blue-400" />
        <Tile href="/dashboard/tutor/help" icon="🆘" value={stats.activeHelpRequests} label="Help Requests" tone="text-red-600 dark:text-red-400" />
        <Tile href="/dashboard/tutor/marking" icon="📝" value={stats.pendingMarking} label="Pending Marking" tone="text-orange-600 dark:text-orange-400" />
        <Tile href="/dashboard/tutor/students" icon="⚠️" value={stats.studentsNeedingAttention} label="Need Attention" tone="text-yellow-600 dark:text-yellow-400" />
      </section>

      {/* Lessons to Mark Widget */}
      {submittedLessons.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 border-l-4 border-indigo-500">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Lessons to Mark
              </h2>
              <span className="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-2 rounded-full text-xs font-bold bg-indigo-600 text-white">
                {submittedLessons.length}
              </span>
            </div>
            <Link
              href="/dashboard/tutor/marking"
              className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
            >
              See all in Marking Queue →
            </Link>
          </div>

          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {submittedLessons.map((item) => {
              const subjectColors: Record<string, string> = {
                ENGLISH: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
                MATHEMATICS: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
                SCIENCE: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
                READING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
                WRITING: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200",
                STEM: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
              };
              const subjectClass =
                subjectColors[item.lesson?.subject ?? ""] ??
                "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200";

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-3 gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 shrink-0 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                      {item.student?.name?.[0] ?? "?"}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {item.student?.name ?? "Unknown"}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        #{item.lesson?.lessonNumber} — {item.lesson?.title}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${subjectClass}`}>
                      {item.lesson?.subject}
                    </span>
                    <Link
                      href="/dashboard/tutor/marking"
                      className="text-xs font-medium px-3 py-1.5 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
                    >
                      Mark →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Sessions */}
        <div id="todays-sessions" className="scroll-mt-24 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">📅 Today&apos;s Sessions</h2>
            <Link
              href="/dashboard/tutor/sessions"
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              View All →
            </Link>
          </div>

          {todaySessions.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              No sessions scheduled for today
            </div>
          ) : (
            <div className="space-y-3">
              {todaySessions.map((session) => (
                <Link
                  key={session.id}
                  href={`/dashboard/tutor/sessions/${session.id}`}
                  className="block border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md hover:border-blue-500 transition-all"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                        {session.title}
                      </h3>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {formatTime(session.startTime)}{session.endTime && ` - ${formatTime(session.endTime)}`}
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getSessionStatusColor(session.startTime)}`}>
                      {getTimeUntil(session.startTime)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      👥 {session.studentEnrollments.length} students
                    </span>
                    {session.attendanceRecords.length > 0 && (
                      <span className="text-sm text-green-600 dark:text-green-400">
                        ✓ Attendance marked
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Active Help Requests */}
        <div id="help-requests" className="scroll-mt-24 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">🆘 Help Requests</h2>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              helpRequests.length > 0
                ? "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200"
                : "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200"
            }`}>
              {helpRequests.length} Active
            </span>
          </div>
          <Link href="/dashboard/tutor/help" className="mb-3 inline-flex min-h-11 items-center font-semibold text-blue-700 underline dark:text-blue-300">
            All help requests
          </Link>

          {helpRequests.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              No active help requests 🎉
            </div>
          ) : (
            <ul className="space-y-3 max-h-96 overflow-y-auto">
              {helpRequests.map((request) => (
                <li key={request.id}>
                <LinkCard
                  href={`/dashboard/tutor/help/${request.id}`}
                  className={`p-3 ${
                    request.priority === "URGENT"
                      ? "border-red-500 bg-red-50 dark:bg-red-900/20"
                      : request.priority === "HIGH"
                      ? "border-orange-500 bg-orange-50 dark:bg-orange-900/20"
                      : "border-gray-200 dark:border-gray-700"
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-sm">
                        {request.student.avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element -- user-supplied avatar URL, any host
                          <img
                            src={request.student.avatar}
                            alt={request.student.name}
                            className="w-full h-full rounded-full"
                          />
                        ) : (
                          request.student.name[0]
                        )}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white text-sm">
                          {request.student.name}
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">
                          {new Date(request.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      request.priority === "URGENT"
                        ? "bg-red-600 text-white"
                        : request.priority === "HIGH"
                        ? "bg-orange-600 text-white"
                        : "bg-blue-600 text-white"
                    }`}>
                      {request.priority}
                    </span>
                  </div>
                  {request.exercise && (
                    <div className="text-sm text-gray-700 dark:text-gray-300 mb-1">
                      📚 {request.exercise.title}
                    </div>
                  )}
                  {request.message && (
                    <div className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                      {request.message}
                    </div>
                  )}
                </LinkCard>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pending Marking */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">📝 Pending Marking</h2>
            <Link
              href="/dashboard/tutor/marking"
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              View All →
            </Link>
          </div>

          {pendingMarking.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              All caught up! 🎉
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {pendingMarking.slice(0, 10).map((homework) => (
                <Link
                  key={homework.id}
                  href="/dashboard/tutor/marking"
                  className="block border border-gray-200 dark:border-gray-700 rounded-lg p-3 hover:shadow-md hover:border-blue-500 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-sm">
                        {homework.student.avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element -- user-supplied avatar URL, any host
                          <img
                            src={homework.student.avatar}
                            alt={homework.student.name}
                            className="w-full h-full rounded-full"
                          />
                        ) : (
                          homework.student.name[0]
                        )}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white text-sm">
                          {homework.student.name}
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">
                          {homework.exercise.title}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-500">
                      {homework.submittedAt &&
                        new Date(homework.submittedAt).toLocaleDateString()}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Students Needing Attention */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">⚠️ Need Attention</h2>
            <Link
              href="/dashboard/tutor/students"
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              View All →
            </Link>
          </div>

          {studentsNeedingAttention.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              All students on track! ✨
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {studentsNeedingAttention.map((student) => (
                <Link
                  key={student.id}
                  href={`/dashboard/tutor/students/${student.id}`}
                  className="block border border-yellow-200 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-3 hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-yellow-100 dark:bg-yellow-900 flex items-center justify-center text-sm">
                        {student.avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element -- user-supplied avatar URL, any host
                          <img
                            src={student.avatar}
                            alt={student.name}
                            className="w-full h-full rounded-full"
                          />
                        ) : (
                          student.name[0]
                        )}
                      </div>
                      <div className="font-medium text-gray-900 dark:text-white text-sm">
                        {student.name}
                      </div>
                    </div>
                    <div className="text-sm font-bold text-yellow-700 dark:text-yellow-400">
                      {Math.round(student.averageProgress)}%
                    </div>
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    Avg Progress: {Math.round(student.averageProgress)}% •
                    Recent Score: {Math.round(student.averageScore)}%
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">⚡ Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link
            href="/dashboard/tutor/planner"
            className="flex flex-col items-center gap-2 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:shadow-md hover:border-blue-500 transition-all"
          >
            <div className="text-3xl">📅</div>
            <div className="text-sm font-medium text-gray-900 dark:text-white text-center">
              Plan Session
            </div>
          </Link>

          <Link
            href="/dashboard/tutor/marking"
            className="flex flex-col items-center gap-2 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:shadow-md hover:border-blue-500 transition-all"
          >
            <div className="text-3xl">📝</div>
            <div className="text-sm font-medium text-gray-900 dark:text-white text-center">
              Mark Work
            </div>
          </Link>

          <Link
            href="/dashboard/tutor/content-library"
            className="flex flex-col items-center gap-2 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:shadow-md hover:border-blue-500 transition-all"
          >
            <div className="text-3xl">📚</div>
            <div className="text-sm font-medium text-gray-900 dark:text-white text-center">
              Browse Content
            </div>
          </Link>

          <Link
            href="/dashboard/tutor/students"
            className="flex flex-col items-center gap-2 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:shadow-md hover:border-blue-500 transition-all"
          >
            <div className="text-3xl">👥</div>
            <div className="text-sm font-medium text-gray-900 dark:text-white text-center">
              View Students
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

function Tile({ href, icon, value, label, tone }: { href: string; icon: string; value: number; label: string; tone: string }) {
  return (
    <Link
      href={href}
      className="block min-h-11 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 transition-all hover:-translate-y-0.5 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="text-3xl" aria-hidden="true">{icon}</div>
        <div className={`text-2xl font-bold ${tone}`}>{value}</div>
      </div>
      <div className="text-sm text-gray-600 dark:text-gray-400">{label}</div>
    </Link>
  );
}
