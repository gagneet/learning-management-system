// @featuretrace:list-toolkit — Admin courses: search title, status filter, sort, pages (UX-7c; was uncapped).
// @featuretrace:p7-admin — Template B: a table of courses with status in words, tutor, modules and students.
// Layer: frontend
// Data flow: searchParams → parseListParams(ADMIN_COURSES_SPEC) → adminCoursesWhere (centre) → list
// Related: lib/list-specs.ts, components/list/*, components/templates/ListPage.tsx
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
      {courses.length === 0 ? (
        <EmptyState filtered={filtered} clearHref={BASE} none="No courses yet." />
      ) : (
        <DataTable caption="Courses" minWidth={760}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Course</th>
              <th scope="col" className={TH}>Status</th>
              <th scope="col" className={TH}>Tutor</th>
              <th scope="col" className={`${TH} text-right`}>Modules</th>
              <th scope="col" className={`${TH} text-right`}>Students</th>
              <th scope="col" className={`${TH} text-right`}>
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course) => {
              const chip = STATUS_CHIP[course.status];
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
                  </td>
                  <td className={`${TD} text-ink-2 dark:text-gray-300`}>{course.teacher.name}</td>
                  <td className={`${TD} text-right font-mono`}>{course._count.modules}</td>
                  <td className={`${TD} text-right font-mono`}>{course._count.enrollments}</td>
                  <td className={`${TD} text-right`}>
                    <Link href={`/courses/${course.slug}`} className={textLink} aria-label={`View course: ${course.title}`}>
                      View course
                    </Link>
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
