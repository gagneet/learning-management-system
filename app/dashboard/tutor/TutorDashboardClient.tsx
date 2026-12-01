"use client";

import Link from "next/link";
import { CollapsibleSection } from "@/components/dashboard/CollapsibleSection";
import { ActionCardsSection } from "@/components/dashboard/ActionCardsSection";
import { LinkCard, StatTile } from "@/components/ui/Card";
import { getActionCardsForRole } from "@/components/dashboard/config/dashboardActions";
import { ProgressBar } from "@/components/ProgressBar";
import type {
  Course,
  Enrollment,
  Session,
  User,
  Module,
  Lesson,
} from "@prisma/client";

interface TutorDashboardData {
  userName: string;
  courses: (Course & {
    _count: {
      enrollments: number;
      modules: number;
    };
    modules: (Module & {
      _count: {
        lessons: number;
      };
    })[];
  })[];
  enrollments: (Enrollment & {
    user: Pick<User, "id" | "name" | "email">;
    course: {
      id: string;
      title: string;
    };
  })[];
  upcomingSessions: (Session & {
    studentEnrollments: {
      course: { title: string } | null;
      lesson: { title: string } | null;
    }[];
    attendanceRecords: { id: string }[];
  })[];
  todaySessions: (Session & {
    studentEnrollments: {
      course: { title: string } | null;
      lesson: { title: string } | null;
    }[];
    attendanceRecords: { id: string }[];
  })[];
  totalStudents: number;
  avgProgress: number;
  markingQueue: (Enrollment & {
    user: Pick<User, "id" | "name" | "email">;
    course: {
      id: string;
      title: string;
    };
  })[];
  notStarted: (Enrollment & {
    user: Pick<User, "id" | "name" | "email">;
    course: {
      id: string;
      title: string;
    };
  })[];
}

export function TutorDashboardClient({ data }: { data: TutorDashboardData }) {
  const {
    userName,
    courses,
    enrollments,
    upcomingSessions,
    todaySessions,
    totalStudents,
    avgProgress,
    markingQueue,
    notStarted,
  } = data;

  // Get action cards with dynamic badges
  const actionCards = getActionCardsForRole("TEACHER", {
    activeStudentsCount: totalStudents,
    markingQueueCount: markingQueue.length,
  });

  return (
    <>
      {/* Welcome - Always visible */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
          Today&apos;s Sessions
        </h1>
      </div>

      {/* Quick Actions - NEW */}
      <CollapsibleSection
        title="Quick Actions"
        icon="🚀"
        defaultExpanded={true}
        persistKey="tutor-actions"
      >
        <ActionCardsSection actions={actionCards} columns={3} />
      </CollapsibleSection>

      {/* My Day Stats - Always visible first */}
      <CollapsibleSection
        title="Today's Session Stats"
        icon="📊"
        defaultExpanded={true}
        persistKey="tutor-stats"
      >
        <div className="grid md:grid-cols-4 gap-6 mt-4">
          <StatTile href="/dashboard/tutor/courses" label="My Courses" value={courses.length} valueClassName="text-blue-700 dark:text-blue-300" />
          <StatTile href="/dashboard/tutor/students" label="Total Students" value={totalStudents} valueClassName="text-green-700 dark:text-green-300" />
          <StatTile href="/dashboard/tutor/students" label="Avg Progress" value={`${avgProgress.toFixed(0)}%`} valueClassName="text-purple-700 dark:text-purple-300" />
          <StatTile href="/dashboard/tutor/sessions" label="Upcoming Sessions" value={upcomingSessions.length} valueClassName="text-orange-700 dark:text-orange-300" />
        </div>
      </CollapsibleSection>

      {/* Classes Today */}
      <CollapsibleSection
        title="Classes Today"
        icon="📅"
        badge={todaySessions.length > 0 ? todaySessions.length : undefined}
        defaultExpanded={true}
        persistKey="tutor-today"
      >
        {todaySessions.length > 0 ? (
          <div className="space-y-4 mt-4">
            {todaySessions.map((s) => (
              // The card can't be one <Link>: it contains the external Join <a>, and nested anchors break hydration.
              <div key={s.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-lg text-gray-900 dark:text-white">
                          <Link href={`/dashboard/tutor/sessions/${s.id}`} className="hover:underline">
                            {s.title}
                          </Link>
                        </h4>
                        <span className={`px-2 py-1 text-xs rounded font-semibold ${
                          s.status === "LIVE"
                            ? "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200"
                            : s.status === "COMPLETED"
                            ? "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200"
                            : "bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200"
                        }`}>
                          {s.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        {s.studentEnrollments[0]?.course?.title || 'Course'} - {s.studentEnrollments[0]?.lesson?.title || 'Lesson'}
                      </p>
                      <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                        <span>{new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {s.endTime && (
                          <span>- {new Date(s.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        )}
                        <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                          {s.provider}
                        </span>
                        <span>{s.attendanceRecords.length} present</span>
                      </div>
                    </div>
                    {s.sessionMode === "ONLINE" && s.meetingLink && s.status !== "COMPLETED" && (
                      <a
                        href={s.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center justify-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm whitespace-nowrap"
                      >
                        {s.status === "LIVE" ? "Join Now" : "Open Session"}
                      </a>
                    )}
                  </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-600 dark:text-gray-400 text-center py-4 mt-4">
            No classes scheduled for today.
          </p>
        )}
      </CollapsibleSection>

      {/* Marking Queue */}
      <CollapsibleSection
        title="Marking Queue"
        icon="📝"
        badge={markingQueue.length > 0 ? markingQueue.length : undefined}
        defaultExpanded={true}
        persistKey="tutor-marking"
      >
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 mt-4">
          Students with less than 50% progress who need attention
        </p>
        {markingQueue.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Course
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Progress
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {markingQueue.map((enrollment) => (
                  <tr key={enrollment.id}>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {enrollment.user.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {enrollment.course.title}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <ProgressBar
                        progress={enrollment.progress}
                        showLabel={true}
                        color="bg-orange-500"
                        className="max-w-[150px]"
                      />
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className="px-2 py-1 bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200 rounded text-xs">
                        Needs Review
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-600 dark:text-gray-400 text-center py-4">
            No students currently in the marking queue.
          </p>
        )}

        {/* Not Started Alert */}
        {notStarted.length > 0 && (
          <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-200">
              {notStarted.length} student(s) haven&apos;t started their course yet
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {notStarted.slice(0, 5).map((e) => (
                <Link
                  key={e.id}
                  href={`/dashboard/tutor/students/${e.userId}`}
                  className="inline-flex min-h-11 items-center rounded bg-yellow-100 px-3 text-sm text-yellow-900 underline hover:bg-yellow-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 dark:bg-yellow-900 dark:text-yellow-100"
                >
                  {e.user.name} - {e.course.title}
                </Link>
              ))}
              {notStarted.length > 5 && (
                <span className="text-xs text-yellow-600 dark:text-yellow-400">
                  + {notStarted.length - 5} more
                </span>
              )}
            </div>
          </div>
        )}
      </CollapsibleSection>

      {/* Upcoming Sessions */}
      {upcomingSessions.length > 0 && (
        <CollapsibleSection
          title="Upcoming Sessions"
          icon="📆"
          badge={upcomingSessions.length}
          defaultExpanded={false}
          persistKey="tutor-upcoming"
        >
          <div className="space-y-4 mt-4">
            {upcomingSessions.map((s) => (
              <LinkCard
                key={s.id}
                href={`/dashboard/tutor/sessions/${s.id}`}
                title={s.title}
                description={`${s.studentEnrollments[0]?.course?.title || "Course"} - ${s.studentEnrollments[0]?.lesson?.title || "Lesson"}`}
                actions={
                  s.sessionMode === "ONLINE" && s.meetingLink && (
                    <a
                      href={s.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center rounded-lg bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500"
                    >
                      Join Session
                    </a>
                  )
                }
              >
                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-gray-700 dark:text-gray-300">
                  <span>{new Date(s.startTime).toLocaleDateString()}</span>
                  <span>{new Date(s.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  <span className="rounded bg-blue-100 px-2 py-1 text-xs text-blue-800 dark:bg-blue-900 dark:text-blue-200">{s.provider}</span>
                </div>
              </LinkCard>
            ))}
          </div>
        </CollapsibleSection>
      )}

      {/* My Courses */}
      <CollapsibleSection
        title="My Courses"
        icon="📚"
        badge={courses.length}
        defaultExpanded={false}
        persistKey="tutor-courses"
      >

        {courses.length > 0 ? (
          <div className="space-y-4">
            {courses.map((course) => {
              const totalLessons = course.modules.reduce(
                (sum, module) => sum + module._count.lessons,
                0
              );
              return (
                <div
                  key={course.id}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-semibold text-lg text-gray-900 dark:text-white mb-1">
                        {course.title}
                      </h4>
                      <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-2">
                        <span>{course._count.enrollments} students</span>
                        <span>{totalLessons} lessons</span>
                        <span>{course._count.modules} modules</span>
                      </div>
                      <span className={`inline-block px-2 py-1 text-xs rounded ${
                        course.status === "PUBLISHED"
                          ? "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200"
                          : "bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200"
                      }`}>
                        {course.status}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        href={`/courses/${course.slug}`}
                        className="inline-flex min-h-11 items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm whitespace-nowrap"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-gray-600 dark:text-gray-400 text-center py-8">
            No courses assigned to you.
          </p>
        )}
      </CollapsibleSection>

      {/* Student Analytics */}
      {enrollments.length > 0 && (
        <CollapsibleSection
          title="Student Analytics"
          icon="📈"
          defaultExpanded={false}
          persistKey="tutor-analytics"
        >
          <div className="overflow-x-auto mt-4">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Course
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Progress
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Enrolled
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {enrollments.slice(0, 10).map((enrollment) => (
                  <tr key={enrollment.id}>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {enrollment.user.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {enrollment.course.title}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <ProgressBar
                        progress={enrollment.progress}
                        showLabel={true}
                        className="max-w-[150px]"
                      />
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {new Date(enrollment.enrolledAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CollapsibleSection>
      )}
    </>
  );
}
