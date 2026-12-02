// @featuretrace:list-toolkit — Content library (template B): Courses / Exercises views as a card grid; search, course and
//                            exercise-type filters in the URL, paged (UX-7d).
// Layer: frontend
// Data flow: searchParams → parseListParams(CONTENT_SPEC) → contentCoursesWhere / contentExercisesWhere (centre) → card grid
// Related: lib/list-specs.ts, components/list/*, components/templates/ListPage.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { ExerciseType } from "@prisma/client";
import { BookOpen, FileText } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listHref, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { CONTENT_SPEC, contentCoursesWhere, contentExercisesWhere } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { ListPage } from "@/components/templates";
import { Card, LinkCard } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Segmented } from "@/components/ui/Segmented";

const BASE = "/dashboard/tutor/content-library";
const word = (v: string) => v.replace(/_/g, " ").toLowerCase();
const Word = (v: string) => word(v).replace(/^./, (c) => c.toUpperCase());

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
  const narrowed = filtered && (p.q !== "" || Boolean(p.filters.course) || Boolean(p.filters.type)); // picking a view isn't narrowing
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
            id: true, title: true, exerciseType: true, difficulty: true, maxScore: true, timeLimit: true,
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
    <ListPage
      eyebrow="Content"
      title="Content Library"
      description="Browse the courses and course exercises in your centre. Level-lesson exercises are planned automatically from each student's level."
      toolbar={
        <>
          <Segmented
            label="Show"
            value={view}
            options={[
              { value: "courses", label: "Courses", href: listHref(BASE, {}, {}) },
              { value: "exercises", label: "All Exercises", href: listHref(BASE, {}, { view: "exercises" }) },
            ]}
          />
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
                ? [
                    { name: "course", label: "Course", value: p.filters.course, any: "All courses", options: courseOptions.map((c) => [c.id, c.title] as const) },
                    { name: "type", label: "Type", value: p.filters.type, any: "All types", options: Object.values(ExerciseType).map((t) => [t, Word(t)] as const) },
                  ]
                : []),
              { name: "dir", label: "Order", value: p.dir, options: [["asc", "A–Z"], ["desc", "Z–A"]] },
            ]}
          >
            {view === "exercises" && <input type="hidden" name="view" value="exercises" />}
          </ListToolbar>
        </>
      }
      pager={<Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      {total === 0 ? (
        <EmptyState filtered={narrowed} clearHref={clearHref} none={view === "courses" ? "No courses in your centre yet." : "No course exercises yet."} />
      ) : view === "courses" ? (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <li key={course.id}>
              <LinkCard
                href={`/courses/${course.slug}`}
                title={course.title}
                as="h2"
                icon={<BookOpen className="h-5 w-5" />}
                badge={word(course.status)}
                description={`${course._count.courseUnits} content unit${course._count.courseUnits === 1 ? "" : "s"}`}
                className="h-full"
              >
                {course.courseUnits.length > 0 && (
                  <ul className="mt-3 flex flex-col gap-1 border-t border-line-soft pt-3 dark:border-gray-700">
                    {course.courseUnits.map((unit) => (
                      <li key={unit.id} className="truncate text-[13px] text-ink-2 dark:text-gray-300">{unit.title}</li>
                    ))}
                  </ul>
                )}
              </LinkCard>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {exercises.map((ex) => (
            <li key={ex.id}>
              <Card className="flex h-full flex-col gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Chip>{Word(ex.exerciseType)}</Chip>
                  {ex.difficulty && <Chip bg="#FCF5DD" ink="#6B4E05">{Word(ex.difficulty)}</Chip>}
                </div>
                <h2 className="flex items-start gap-2 text-base font-semibold text-ink dark:text-white">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-ink-2 dark:text-gray-300" aria-hidden="true" />
                  {ex.title}
                </h2>
                <p className="text-[13px] text-ink-2 dark:text-gray-300">
                  {ex.lesson?.module.course.title}
                  {ex.lesson && ` · Module ${ex.lesson.module.order} · ${ex.lesson.title}`}
                </p>
                <p className="mt-auto font-mono text-xs text-ink-3 dark:text-gray-400">
                  {ex.maxScore} mark{ex.maxScore === 1 ? "" : "s"}
                  {ex.timeLimit ? ` · ${ex.timeLimit} min` : ""}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </ListPage>
  );
}
