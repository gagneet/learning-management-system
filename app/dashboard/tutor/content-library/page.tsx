// @featuretrace:list-toolkit — Content library: Courses / Exercises views, search and course filter in the URL, paged (UX-7d).
// Layer: frontend
// Data flow: searchParams → parseListParams(CONTENT_SPEC) → contentCoursesWhere / contentExercisesWhere (centre) → grid / table
// Related: lib/list-specs.ts, components/list/*
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, ChevronRight } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listHref, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { CONTENT_SPEC, contentCoursesWhere, contentExercisesWhere } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";

const BASE = "/dashboard/tutor/content-library";
const th = "px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300";
const word = (v: string) => v.replace(/_/g, " ").toLowerCase();

export default async function ContentLibraryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER" && user.role !== "CENTER_ADMIN" && user.role !== "CENTER_SUPERVISOR" && user.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  const p = parseListParams(await searchParams, CONTENT_SPEC);
  const view = p.filters.view === "exercises" ? "exercises" : "courses";
  const { current, filtered, stateKey } = listState(p, CONTENT_SPEC);
  const narrowed = filtered && (p.q !== "" || Boolean(p.filters.course)); // picking a view isn't narrowing
  const cw = contentCoursesWhere(user.centerId, p);
  const ew = contentExercisesWhere(user.centerId, p);

  const [total, courses, exercises, courseOptions] = await Promise.all([
    view === "courses" ? prisma.course.count({ where: cw }) : prisma.exercise.count({ where: ew }),
    view === "courses"
      ? prisma.course.findMany({
          where: cw,
          select: {
            id: true, title: true, slug: true, status: true,
            courseUnits: { select: { id: true, title: true }, take: 3 },
            _count: { select: { courseUnits: true } },
          },
          orderBy: { title: p.dir },
          skip: p.skip,
          take: p.take,
        })
      : Promise.resolve([]),
    view === "exercises"
      ? prisma.exercise.findMany({
          where: ew,
          select: {
            id: true, title: true, exerciseType: true, difficulty: true,
            lesson: { select: { title: true, module: { select: { order: true, course: { select: { title: true } } } } } },
          },
          orderBy: { title: p.dir },
          skip: p.skip,
          take: p.take,
        })
      : Promise.resolve([]),
    view === "exercises"
      ? prisma.course.findMany({ where: { centerId: user.centerId }, select: { id: true, title: true }, orderBy: { title: "asc" } })
      : Promise.resolve([]),
  ]);
  const clearHref = view === "exercises" ? `${BASE}?view=exercises` : BASE;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <main id="main-content" className="container mx-auto px-4 py-8 flex-1 scroll-mt-20 space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Content Library</h1>
            <p className="text-gray-700 dark:text-gray-300 mt-1">Browse teaching materials</p>
          </div>
          <nav aria-label="Show" className="flex gap-2">
            {([["courses", "Courses"], ["exercises", "All Exercises"]] as const).map(([v, label]) => (
              <Link
                key={v}
                href={listHref(BASE, {}, v === "courses" ? {} : { view: v })}
                aria-current={view === v ? "page" : undefined}
                className={`inline-flex min-h-11 items-center px-4 rounded-lg ${
                  view === v
                    ? "bg-blue-600 text-white"
                    : "bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-600"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <ListToolbar
          id="content"
          label={view === "courses" ? "Courses" : "Exercises"}
          searchLabel={view === "courses" ? "Search course title" : "Search exercise title"}
          stateKey={stateKey}
          clearHref={clearHref}
          filtered={narrowed}
          total={total}
          noun={view === "courses" ? ["course", "courses"] : ["exercise", "exercises"]}
          selects={[
            ...(view === "exercises"
              ? [{ name: "course", label: "Course", value: p.filters.course, any: "All courses", options: courseOptions.map((c) => [c.id, c.title] as const) }]
              : []),
            { name: "dir", label: "Order", value: p.dir, options: [["asc", "A–Z"], ["desc", "Z–A"]] },
          ]}
        >
          {view === "exercises" && <input type="hidden" name="view" value="exercises" />}
        </ListToolbar>

        {total === 0 ? (
          <EmptyState filtered={narrowed} clearHref={clearHref} none={view === "courses" ? "No courses in your centre yet." : "No course exercises yet."} />
        ) : view === "courses" ? (
          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <li key={course.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="h-32 bg-gradient-to-r from-blue-700 to-indigo-800 p-6 flex flex-col justify-end">
                  <h2 className="text-xl font-bold text-white leading-tight">{course.title}</h2>
                </div>
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-700 dark:text-gray-300">Content units</span>
                    <span className="font-semibold text-gray-900 dark:text-white">{course._count.courseUnits}</span>
                  </div>
                  <ul className="space-y-2">
                    {course.courseUnits.map((unit) => (
                      <li key={unit.id} className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200">
                        <BookOpen className="h-4 w-4 text-blue-600" aria-hidden="true" />
                        <span className="truncate">{unit.title}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center">
                    <span className="text-xs font-medium px-2 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 rounded">{word(course.status)}</span>
                    <Link href={`/courses/${course.slug}`} className="inline-flex min-h-11 items-center gap-1 text-blue-700 dark:text-blue-300 text-sm font-semibold underline">
                      View details<span className="sr-only">: {course.title}</span> <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
            <table className="w-full text-left">
              <caption className="sr-only">Course exercises</caption>
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th scope="col" className={th}>Exercise</th>
                  <th scope="col" className={th}>Course / level</th>
                  <th scope="col" className={th}>Type</th>
                  <th scope="col" className={th}>Difficulty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {exercises.map((ex) => (
                  <tr key={ex.id}>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900 dark:text-white">{ex.title}</div>
                      <div className="text-xs text-gray-700 dark:text-gray-300 mt-1">{ex.lesson?.title}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white font-medium">{ex.lesson?.module.course.title}</div>
                      <div className="text-xs text-gray-700 dark:text-gray-300 mt-1">Level {ex.lesson?.module.order}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded font-medium">{word(ex.exerciseType)}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-800 dark:text-gray-200">{ex.difficulty ? word(ex.difficulty) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
      </main>
    </div>
  );
}
