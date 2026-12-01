"use client";

import Link from "next/link";
import { CollapsibleSection } from "@/components/dashboard/CollapsibleSection";
import { ActionCardsSection } from "@/components/dashboard/ActionCardsSection";
import { LinkCard, StatTile } from "@/components/ui/Card";
import { getActionCardsForRole } from "@/components/dashboard/config/dashboardActions";
import { ProgressBar } from "@/components/ProgressBar";
import type {
  AcademicProfile,
  GamificationProfile,
  Enrollment,
  Session,
  Achievement,
  Course,
  User,
  Module,
  Lesson,
  Progress
} from "@prisma/client";
import type { BadgeView } from "@/lib/gamification-utils";

interface StudentDashboardData {
  userName: string;
  /** Centre rewards switch (lib/gamification-settings.ts): false hides XP, level and badges. */
  rewards: boolean;
  academicProfile: AcademicProfile | null;
  gamificationProfile: (GamificationProfile & {
    badges: BadgeView[];
    achievements: Achievement[];
  }) | null;
  // ⚡ Bolt: Removed unused nested modules/lessons to optimize data transfer
  enrollments: (Enrollment & {
    course: Course & {
      teacher: Pick<User, "name" | "email">;
    };
  })[];
  upcomingSessions: (Session & {
    studentEnrollments: {
      course: { title: string } | null;
      lesson: { title: string } | null;
    }[];
  })[];
  todaySessions: (Session & {
    studentEnrollments: {
      course: { title: string } | null;
      lesson: { title: string } | null;
    }[];
  })[];
  completedCourses: number;
  avgProgress: number;
  pendingLessons: Array<{
    lessonTitle: string;
    courseTitle: string;
    courseSlug: string;
    moduleName: string;
  }>;
}

export function StudentDashboardClient({
  data,
}: {
  data: StudentDashboardData;
}) {
  const {
    userName,
    academicProfile,
    gamificationProfile,
    enrollments,
    upcomingSessions,
    todaySessions,
    completedCourses,
    avgProgress,
    pendingLessons,
    rewards,
  } = data;

  // Get action cards with dynamic badges
  const actionCards = getActionCardsForRole("STUDENT", {
    todaySessionsCount: todaySessions.length,
    pendingLessonsCount: pendingLessons.length,
    gamificationLevel: gamificationProfile?.level,
  }).filter((card) => rewards || card.href !== "/dashboard/student/gamification");

  return (
    <>
      {/* Welcome Section - Always visible */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Welcome back, {userName}!
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Keep learning and growing every day!
        </p>
      </div>

      {/* Quick Actions - NEW */}
      <CollapsibleSection
        title="Quick Actions"
        icon="🚀"
        defaultExpanded={true}
        persistKey="student-actions"
      >
        <ActionCardsSection actions={actionCards} columns={3} />
      </CollapsibleSection>

      {/* Top Stats Row */}
      <CollapsibleSection
        title="My Stats"
        icon="📊"
        defaultExpanded={true}
        persistKey="student-stats"
      >
        <div className="grid md:grid-cols-4 gap-6 mt-4">
          <StatTile href="/dashboard/student/sessions" icon="📅" value={todaySessions.length} label="Today's Lessons" valueClassName="text-white" labelClassName="text-white" surface="border-transparent bg-gradient-to-br from-indigo-600 to-indigo-800" />
          {rewards && (
            <StatTile href="/dashboard/student/gamification" icon="⭐" value={gamificationProfile?.xp || 0} label="Total XP" valueClassName="text-white" labelClassName="text-white" surface="border-transparent bg-gradient-to-br from-blue-600 to-blue-800" />
          )}
          <StatTile
            href="/dashboard/student/assessment"
            icon="📖"
            value={academicProfile?.readingAge ? `${academicProfile.readingAge.toFixed(1)} yrs` : "N/A"}
            label="Reading Age"
            valueClassName="text-white" labelClassName="text-white"
            surface="border-transparent bg-gradient-to-br from-green-600 to-green-800"
          />
          {rewards && (
            <StatTile href="/dashboard/student/gamification" icon="🏆" value={gamificationProfile?.level || 1} label="Level" valueClassName="text-white" labelClassName="text-white" surface="border-transparent bg-gradient-to-br from-orange-600 to-orange-800" />
          )}
        </div>

        {rewards && (
          <div className="grid md:grid-cols-2 gap-6 mt-6">
            <StatTile href="/dashboard/student/gamification" icon="🎖️" value={gamificationProfile?.badges.length || 0} label="Badges Earned" valueClassName="text-purple-700 dark:text-purple-300" />
          </div>
        )}
      </CollapsibleSection>

      {/* Academic Profile */}
      {academicProfile && (
        <CollapsibleSection
          title="Academic Profile"
          icon="🎓"
          defaultExpanded={false}
          persistKey="student-academic"
        >
          <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-6 mt-4">
            {academicProfile.readingAge && (
              <Link href="/dashboard/student/assessment" className="block text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:shadow-md transition-shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
                <div className="text-3xl mb-2" aria-hidden="true">📖</div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Reading Age</h4>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {academicProfile.readingAge.toFixed(1)} yrs
                </p>
              </Link>
            )}
            {academicProfile.numeracyAge && (
              <Link href="/dashboard/student/assessment" className="block text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg hover:shadow-md transition-shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
                <div className="text-3xl mb-2" aria-hidden="true">🔢</div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Numeracy Age</h4>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {academicProfile.numeracyAge.toFixed(1)} yrs
                </p>
              </Link>
            )}
            {academicProfile.spellingAge && (
              <Link href="/dashboard/student/assessment" className="block text-center p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg hover:shadow-md transition-shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
                <div className="text-3xl mb-2" aria-hidden="true">🔤</div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Spelling Age</h4>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {academicProfile.spellingAge.toFixed(1)} yrs
                </p>
              </Link>
            )}
            {academicProfile.comprehensionIndex && (
              <Link href="/dashboard/student/assessment" className="block text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg hover:shadow-md transition-shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
                <div className="text-3xl mb-2" aria-hidden="true">🧠</div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Comprehension</h4>
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {academicProfile.comprehensionIndex.toFixed(0)}%
                </p>
              </Link>
            )}
            {academicProfile.writingProficiency && (
              <Link href="/dashboard/student/assessment" className="block text-center p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg hover:shadow-md transition-shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
                <div className="text-3xl mb-2" aria-hidden="true">✍️</div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Writing</h4>
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {academicProfile.writingProficiency.toFixed(0)}%
                </p>
              </Link>
            )}
          </div>
        </CollapsibleSection>
      )}

      {/* Upcoming Sessions */}
      <CollapsibleSection
        title="Upcoming Sessions"
        icon="📅"
        badge={upcomingSessions.length > 0 ? upcomingSessions.length : undefined}
        defaultExpanded={true}
        persistKey="student-sessions"
      >
        {upcomingSessions.length > 0 ? (
          <div className="space-y-4 mt-4">
            {upcomingSessions.map((s) => (
              <LinkCard
                key={s.id}
                href={`/dashboard/student/session/${s.id}`}
                title={s.title}
                description={`${s.studentEnrollments[0]?.course?.title || "Course"} - ${s.studentEnrollments[0]?.lesson?.title || "Lesson"}`}
                actions={
                  s.meetingLink && (
                    <a
                      href={s.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center rounded-lg bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500"
                    >
                      Join
                    </a>
                  )
                }
              >
                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-gray-700 dark:text-gray-300">
                  <span>{new Date(s.startTime).toLocaleDateString()}</span>
                  <span>{new Date(s.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  <span className="rounded bg-blue-100 px-2 py-1 text-xs text-blue-800 dark:bg-blue-900 dark:text-blue-200">{s.provider}</span>
                  {s.status === "LIVE" && (
                    <span className="rounded bg-red-100 px-2 py-1 text-xs font-semibold text-red-800 dark:bg-red-900 dark:text-red-200">LIVE NOW</span>
                  )}
                </div>
              </LinkCard>
            ))}
          </div>
        ) : (
          <p className="text-gray-600 dark:text-gray-400 text-center py-4 mt-4">
            No upcoming sessions scheduled.
          </p>
        )}
      </CollapsibleSection>

      {/* Assignments Due */}
      <CollapsibleSection
        title="Assignments Due"
        icon="📝"
        badge={pendingLessons.length > 0 ? pendingLessons.length : undefined}
        defaultExpanded={true}
        persistKey="student-assignments"
      >
        {pendingLessons.length > 0 ? (
          <div className="space-y-3 mt-4">
            {pendingLessons.slice(0, 10).map((lesson, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between border border-gray-200 dark:border-gray-700 rounded-lg p-4"
              >
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    {lesson.lessonTitle}
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {lesson.courseTitle} &middot; {lesson.moduleName}
                  </p>
                </div>
                <Link
                  href={`/courses/${lesson.courseSlug}`}
                  className="inline-flex min-h-11 items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm whitespace-nowrap"
                >
                  Start
                </Link>
              </div>
            ))}
            {pendingLessons.length > 10 && (
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                + {pendingLessons.length - 10} more pending lessons
              </p>
            )}
          </div>
        ) : (
          <p className="text-gray-600 dark:text-gray-400 text-center py-4 mt-4">
            All caught up! No pending assignments.
          </p>
        )}
      </CollapsibleSection>

      {/* Course Progress Summary */}
      <CollapsibleSection
        title="Course Progress"
        icon="📈"
        defaultExpanded={false}
        persistKey="student-progress"
      >
        <div className="grid md:grid-cols-3 gap-6 mt-4">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Enrolled Courses
            </h3>
            <p className="text-4xl font-bold text-blue-600 dark:text-blue-400">
              {enrollments.length}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Completed
            </h3>
            <p className="text-4xl font-bold text-green-600 dark:text-green-400">
              {completedCourses}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Avg Progress
            </h3>
            <p className="text-4xl font-bold text-purple-600 dark:text-purple-400">
              {avgProgress.toFixed(0)}%
            </p>
          </div>
        </div>
      </CollapsibleSection>

      {/* My Courses */}
      <CollapsibleSection
        title="My Courses"
        icon="📚"
        badge={enrollments.length}
        defaultExpanded={false}
        persistKey="student-courses"
      >
        {enrollments.length > 0 ? (
          <div className="space-y-4 mt-4">
            {enrollments.map((enrollment) => (
              <LinkCard
                key={enrollment.id}
                href={`/courses/${enrollment.course.slug}`}
                title={enrollment.course.title}
                description={`Instructor: ${enrollment.course.teacher.name}`}
              >
                <div className="mt-2">
                  <ProgressBar progress={enrollment.progress} showLabel={true} />
                </div>
              </LinkCard>
            ))}
          </div>
        ) : (
          <p className="text-gray-600 dark:text-gray-400 text-center py-8 mt-4">
            You haven&apos;t enrolled in any courses yet.{" "}
            <Link href="/courses" className="text-blue-600 hover:underline">
              Browse courses
            </Link>
          </p>
        )}
      </CollapsibleSection>

      {/* Recent Badges */}
      {rewards && gamificationProfile && gamificationProfile.badges.length > 0 && (
        <CollapsibleSection
          title="Recent Badges"
          icon="🏅"
          badge={gamificationProfile.badges.length}
          defaultExpanded={false}
          persistKey="student-badges"
        >
          <div className="grid md:grid-cols-5 gap-4 mt-4">
            {gamificationProfile.badges.map((badge) => (
              <LinkCard
                key={badge.id}
                href="/dashboard/student/gamification"
                title={badge.name}
                as="h4"
                titleClassName="text-sm font-semibold text-gray-900 dark:text-white"
                icon={<span className="text-4xl">{badge.iconUrl && !/^(https?:|\/)/.test(badge.iconUrl) ? badge.iconUrl : "🏅"}</span>}
                description={badge.category}
                className="text-center"
                surface="border-yellow-200 bg-gradient-to-br from-yellow-100 to-yellow-200 dark:border-yellow-800 dark:from-yellow-900/40 dark:to-yellow-800/40"
              />
            ))}
          </div>
        </CollapsibleSection>
      )}
    </>
  );
}
