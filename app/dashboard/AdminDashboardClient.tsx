"use client";

import Link from "next/link";
import { CollapsibleSection } from "@/components/dashboard/CollapsibleSection";
import { ActionCardsSection } from "@/components/dashboard/ActionCardsSection";
import { StatTile } from "@/components/ui/Card";
import { getActionCardsForRole } from "@/components/dashboard/config/dashboardActions";
import { ProgressBar } from "@/components/ProgressBar";
import { formatInZone } from "@/lib/academic/timezone";
import type { Enrollment, User, Course } from "@prisma/client";

interface AdminDashboardData {
  userName: string;
  userRole: string;
  centerName?: string;
  courseCount: number;
  avgProgress: number;
  userCount: number;
  activeStudents: number;
  recentEnrollments: (Enrollment & {
    user: Pick<User, "name" | "email">;
    course: Pick<Course, "title"> & { center: { timezone: string } };
  })[];
}

export function AdminDashboardClient({ data }: { data: AdminDashboardData }) {
  const {
    userName,
    userRole,
    centerName,
    courseCount,
    avgProgress,
    userCount,
    activeStudents,
    recentEnrollments,
  } = data;

  // Get action cards for SUPER_ADMIN
  const actionCards = getActionCardsForRole("SUPER_ADMIN", {});

  return (
    <>
      {/* Welcome - Always visible */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Welcome, {userName}!
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          {userRole === "SUPER_ADMIN" ? "Global Admin Overview" : `Center: ${centerName}`}
        </p>
      </div>

      {/* Quick Actions - NEW */}
      <CollapsibleSection
        title="Quick Actions"
        icon="🚀"
        defaultExpanded={true}
        persistKey="admin-actions"
      >
        <ActionCardsSection actions={actionCards} columns={3} />
      </CollapsibleSection>

      {/* Key Metrics */}
      <CollapsibleSection
        title="Key Metrics"
        icon="📊"
        defaultExpanded={true}
        persistKey="admin-metrics"
      >
        <div className="grid md:grid-cols-4 gap-6 mt-4">
          <StatTile href="/admin/courses" label="Total Courses" value={courseCount} valueClassName="text-blue-700 dark:text-blue-300" />
          <StatTile href="/admin/analytics" label="Avg Progress" value={`${avgProgress.toFixed(0)}%`} valueClassName="text-green-700 dark:text-green-300" />
          <StatTile href="/admin/users" label="Active Users" value={userCount} valueClassName="text-purple-700 dark:text-purple-300" />
          <StatTile href="/admin/users" label="Students" value={activeStudents} valueClassName="text-orange-700 dark:text-orange-300" />
        </div>
      </CollapsibleSection>

      {/* Recent Enrollments */}
      <CollapsibleSection
        title="Recent Enrollments"
        icon="🎓"
        badge={recentEnrollments.length > 0 ? recentEnrollments.length : undefined}
        defaultExpanded={true}
        persistKey="admin-enrollments"
      >
        {recentEnrollments.length > 0 ? (
          <div className="overflow-x-auto mt-4" tabIndex={0} role="region" aria-label="Scrollable content">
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
                {recentEnrollments.map((enrollment) => (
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
                      {formatInZone(enrollment.enrolledAt, enrollment.course.center.timezone, "numericDate")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-600 dark:text-gray-400 text-center py-8 mt-4">
            No enrollments yet. Start by creating courses and enrolling students!
          </p>
        )}
      </CollapsibleSection>
    </>
  );
}
