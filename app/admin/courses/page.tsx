// @featuretrace:list-toolkit — Admin courses: search title, status filter, sort, pages (UX-7c; was uncapped).
// Layer: frontend
// Data flow: searchParams → parseListParams(ADMIN_COURSES_SPEC) → adminCoursesWhere (centre) → list
// Related: lib/list-specs.ts, components/list/*
import { CourseStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { ADMIN_COURSES_SPEC, adminCoursesWhere } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

const BASE = "/admin/courses";

export default async function AdminCoursesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  // Only admins can access this page
  if (!["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"].includes(user.role)) {
    redirect("/dashboard");
  }

  const p = parseListParams(await searchParams, ADMIN_COURSES_SPEC);
  const { current, filtered, stateKey } = listState(p, ADMIN_COURSES_SPEC);
  const where = adminCoursesWhere(user, p);
  const [total, courses] = await Promise.all([prisma.course.count({ where }), prisma.course.findMany({
    where,
    include: {
      teacher: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      _count: {
        select: {
          modules: true,
          enrollments: true,
        },
      },
    },
    orderBy: p.sort === "title" ? [{ title: p.dir }] : [{ createdAt: p.dir }],
    skip: p.skip,
    take: p.take,
  })]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">

      <main className="container mx-auto px-4 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  All Courses
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  Manage courses in {user.centerName}
                </p>
              </div>
            </div>
          </div>

          <div className="px-6 pt-6">
            <ListToolbar
              id="courses"
              label="Courses"
              searchLabel="Search course title"
              stateKey={stateKey}
              clearHref={BASE}
              filtered={filtered}
              total={total}
              noun={["course", "courses"]}
              selects={[
                { name: "status", label: "Status", value: p.filters.status, any: "Any", options: Object.values(CourseStatus).map((v) => [v, v.toLowerCase()] as const) },
                { name: "sort", label: "Sort by", value: p.sort, options: [["created", "Date created"], ["title", "Title"]] },
                { name: "dir", label: "Order", value: p.dir, options: [["desc", "Newest / Z–A first"], ["asc", "Oldest / A–Z first"]] },
              ]}
            >
            </ListToolbar>
          </div>

          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {courses.map((course) => (
              <div key={course.id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700 transition">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {course.title}
                      </h3>
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${
                          course.status === "PUBLISHED"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : course.status === "DRAFT"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
                        }`}
                      >
                        {course.status}
                      </span>
                    </div>
                    <p className="text-gray-600 dark:text-gray-400 mt-2">
                      {course.description || "No description"}
                    </p>
                    <div className="flex gap-4 mt-3 text-sm text-gray-500 dark:text-gray-400">
                      <span>Teacher: {course.teacher.name}</span>
                      <span>•</span>
                      <span>{course._count.modules} modules</span>
                      <span>•</span>
                      <span>{course._count.enrollments} students</span>
                    </div>
                  </div>
                  <Link
                    href={`/courses/${course.slug}`}
                    className="ml-4 inline-flex min-h-11 items-center px-4 py-2 bg-blue-700 hover:bg-blue-700 text-white rounded-lg text-sm"
                  >
                    View Course
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {courses.length === 0 && (
            <div className="p-6">
              <EmptyState filtered={filtered} clearHref={BASE} none="No courses yet." />
            </div>
          )}
        </div>
        <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
      </main>
    </div>
  );
}
