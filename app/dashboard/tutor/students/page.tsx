// @featuretrace:list-toolkit — Tutor's students: server-side search, course filter, sort and pages (UX-2 pilot).
// Layer: frontend
// Data flow: searchParams → parseListParams(TUTOR_STUDENTS_SPEC) → User (students in this tutor's courses) → stretched-link cards
// Related: lib/list-specs.ts, components/list/ListToolbar.tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { escapeLike, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { TUTOR_STUDENTS_SPEC } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { StatTile } from "@/components/ui/Card";

const BASE = "/dashboard/tutor/students";

export default async function TutorStudentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER") redirect("/dashboard");

  const p = parseListParams(await searchParams, TUTOR_STUDENTS_SPEC);
  const { current, filtered, stateKey } = listState(p, TUTOR_STUDENTS_SPEC);
  const mine: Prisma.EnrollmentWhereInput = { course: { teacherId: user.id } };
  const where: Prisma.UserWhereInput = {
    enrollments: { some: { ...mine, ...(p.filters.course && { courseId: p.filters.course }) } },
    ...(p.q && {
      OR: [
        { name: { contains: escapeLike(p.q), mode: "insensitive" } },
        { email: { contains: escapeLike(p.q), mode: "insensitive" } },
      ],
    }),
  };

  const [courses, total, allStudents, enrolmentStats, rows] = await Promise.all([
    prisma.course.findMany({ where: { teacherId: user.id }, select: { id: true, title: true }, orderBy: { title: "asc" } }),
    prisma.user.count({ where }),
    prisma.user.count({ where: { enrollments: { some: mine } } }),
    prisma.enrollment.aggregate({ where: mine, _count: true, _avg: { progress: true } }),
    prisma.user.findMany({
      where,
      orderBy: p.sort === "joined" ? [{ createdAt: p.dir }, { name: "asc" }] : [{ name: p.dir }],
      skip: p.skip,
      take: p.take,
      select: {
        id: true, name: true, email: true,
        enrollments: {
          where: mine,
          select: { progress: true, enrolledAt: true, course: { select: { title: true, slug: true } } },
          orderBy: { enrolledAt: "desc" },
        },
      },
    }),
  ]);
  const students = rows.map((s) => ({
    ...s,
    courses: s.enrollments.map((e) => ({ ...e.course, progress: e.progress, enrolledAt: e.enrolledAt })),
    averageProgress: s.enrollments.length ? s.enrollments.reduce((a, e) => a + e.progress, 0) / s.enrollments.length : 0,
  }));

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <main className="container mx-auto space-y-6 px-4 py-8">
        <div>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">My Students</h1>
          <p className="text-gray-700 dark:text-gray-300">Students enrolled in your courses</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <StatTile icon="👥" value={allStudents} label="Total Students" />
          <StatTile icon="📚" value={enrolmentStats._count} label="Total Enrollments" />
          <StatTile icon="📊" value={`${Math.round(enrolmentStats._avg.progress ?? 0)}%`} label="Average Progress" />
        </div>

        <ListToolbar
          id="students"
          label="Students"
          searchLabel="Search name or email"
          stateKey={stateKey}
          clearHref={BASE}
          filtered={filtered}
          total={total}
          noun={["student", "students"]}
          selects={[
            { name: "course", label: "Course", value: p.filters.course, any: "All courses", options: courses.map((c) => [c.id, c.title] as const) },
            { name: "sort", label: "Sort by", value: p.sort, options: [["name", "Name"], ["joined", "Date joined"]] },
            { name: "dir", label: "Order", value: p.dir, options: [["asc", "A–Z / oldest first"], ["desc", "Z–A / newest first"]] },
          ]}
        />

        {students.length === 0 ? (
          <EmptyState filtered={filtered} clearHref={BASE} none="No students enrolled yet — they appear here when they enrol in your courses." />
        ) : (
          <div className="space-y-4">
              {students.map((student) => (
                <article
                  key={student.id}
                  className="relative border border-gray-200 dark:border-gray-700 rounded-lg p-4 transition-shadow hover:shadow-md has-[.card-link:focus-visible]:ring-4 has-[.card-link:focus-visible]:ring-blue-500"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                        {/* Stretched: the whole card opens the profile; course links sit above it (UX-1). */}
                        <Link href={`/dashboard/tutor/students/${student.id}`} className="card-link focus:outline-none after:absolute after:inset-0 after:rounded-lg after:content-['']">
                          {student.name}
                        </Link>
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{student.email}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {Math.round(student.averageProgress)}%
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        Avg. Progress
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                      Enrolled Courses ({student.courses.length}):
                    </h4>
                    <div className="space-y-2">
                      {student.courses.map((course: { slug: string; title: string; progress: number; enrolledAt?: Date }, idx: number) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-sm bg-gray-50 dark:bg-gray-700 p-2 rounded"
                        >
                          <Link
                            href={`/courses/${course.slug}`}
                            className="relative z-10 inline-flex min-h-11 flex-1 items-center text-blue-700 underline dark:text-blue-300"
                          >
                            {course.title}
                          </Link>
                          <div className="flex items-center gap-3">
                            <span className="text-gray-600 dark:text-gray-400">
                              {Math.round(course.progress)}%
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-500">
                              {course.enrolledAt ? new Date(course.enrolledAt).toLocaleDateString() : 'N/A'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </article>
              ))}
          </div>
        )}

        <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
      </main>
    </div>
  );
}
