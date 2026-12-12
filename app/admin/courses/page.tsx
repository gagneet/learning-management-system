// @featuretrace:list-toolkit — Admin courses: search title, status filter, sort, pages (UX-7c; was uncapped).
// @featuretrace:p7-admin — Template B: a table of courses with status in words, tutor, modules and students.
// @featuretrace:admin-screens — R2-12: lessons per course, "No lessons" on an empty published course, Publish / Move to draft (admins).
// @featuretrace:skill-map — AUD-ui-7: a note above the list says English and Maths F–10 are in the Skill Map, with a link.
// Layer: frontend
// Data flow: searchParams → parseListParams(ADMIN_COURSES_SPEC) → adminCoursesWhere (centre) → list
// Related: components/curriculum/SkillMapNote.tsx, lib/list-specs.ts, components/list/*, components/templates/ListPage.tsx
import { CourseStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { ADMIN_COURSES_SPEC, adminCoursesWhere } from "@/lib/list-specs";
import ListToolbar, { textLink } from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { Chip } from "@/components/ui/Chip";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { CourseStatusButton } from "./CourseStatusButton";
import { SkillMapNote } from "@/components/curriculum/SkillMapNote";

const BASE = "/admin/courses";
const STATUS_CHIP: Record<CourseStatus, { bg: string; ink: string; label: string }> = {
  PUBLISHED: { bg: "#E9F5EE", ink: "#1F5C39", label: "Published" },
  DRAFT: { bg: "#FCF5DD", ink: "#6B4E05", label: "Draft" },
  ARCHIVED: { bg: "#F3F1EC", ink: "#4A5260", label: "Archived" },
};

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

  const canPublish = user.role === "SUPER_ADMIN" || user.role === "CENTER_ADMIN";
  const p = parseListParams(await searchParams, ADMIN_COURSES_SPEC);
  const { current, filtered, stateKey } = listState(p, ADMIN_COURSES_SPEC);
  const where = adminCoursesWhere(user, p);
  const [total, courses] = await Promise.all([
    prisma.course.count({ where }),
    prisma.course.findMany({
      where,
      include: {
        teacher: { select: { id: true, name: true, email: true } },
        _count: { select: { modules: true, enrollments: true } },
        modules: { select: { _count: { select: { lessons: true } } } },
      },
      orderBy: p.sort === "title" ? [{ title: p.dir }] : [{ createdAt: p.dir }],
      skip: p.skip,
      take: p.take,
    }),
  ]);

  return (
    <ListPage
      eyebrow={user.centerName}
      title="All Courses"
      description="Every course in the centre, with its tutor and enrolments."
      toolbar={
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
            { name: "status", label: "Status", value: p.filters.status, any: "Any", options: Object.values(CourseStatus).map((v) => [v, STATUS_CHIP[v].label] as const) },
            { name: "sort", label: "Sort by", value: p.sort, options: [["created", "Date created"], ["title", "Title"]] },
            { name: "dir", label: "Order", value: p.dir, options: [["desc", "Newest / Z–A first"], ["asc", "Oldest / A–Z first"]] },
          ]}
        />
      }
      pager={<Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      <SkillMapNote role={user.role} />
      {courses.length === 0 ? (
        <EmptyState filtered={filtered} clearHref={BASE} none="No courses yet." />
      ) : (
        <DataTable caption="Courses" minWidth={880}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Course</th>
              <th scope="col" className={TH}>Status</th>
              <th scope="col" className={TH}>Tutor</th>
              <th scope="col" className={`${TH} text-right`}>Modules</th>
              <th scope="col" className={`${TH} text-right`}>Lessons</th>
              <th scope="col" className={`${TH} text-right`}>Students</th>
              <th scope="col" className={`${TH} text-right`}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course) => {
              const chip = STATUS_CHIP[course.status];
              const lessons = course.modules.reduce((a, mo) => a + mo._count.lessons, 0);
              return (
                <tr key={course.id} className="hover:bg-paper dark:hover:bg-gray-700/50">
                  <td className={TD}>
                    <span className="font-medium">{course.title}</span>
                    <span className="mt-0.5 block max-w-[48ch] text-xs text-ink-2 line-clamp-2 dark:text-gray-300">{course.description || "No description"}</span>
                  </td>
                  <td className={TD}>
                    <Chip bg={chip.bg} ink={chip.ink}>
                      {chip.label}
                    </Chip>
                    {course.status === "PUBLISHED" && lessons === 0 && (
                      <span className="mt-1 block text-xs font-medium text-amber-700 dark:text-amber-300">No lessons: students see an empty course</span>
                    )}
                  </td>
                  <td className={`${TD} text-ink-2 dark:text-gray-300`}>{course.teacher.name}</td>
                  <td className={`${TD} text-right font-mono`}>{course._count.modules}</td>
                  <td className={`${TD} text-right font-mono`}>{lessons}</td>
                  <td className={`${TD} text-right font-mono`}>{course._count.enrollments}</td>
                  <td className={`${TD} text-right`}>
                    <span className="inline-flex items-start gap-4">
                      {canPublish && course.status !== "ARCHIVED" && <CourseStatusButton id={course.id} title={course.title} status={course.status} />}
                      <Link href={`/courses/${course.slug}`} className={`${textLink} inline-flex min-h-11 items-center`} aria-label={`View course: ${course.title}`}>
                        View course
                      </Link>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
    </ListPage>
  );
}
