// @featuretrace:tutor-courses — My Courses (template B): the tutor's add-on courses with modules, lessons and enrolments.
// Layer: frontend
// Data flow: auth() → prisma.course (teacherId = me; module/lesson counts, latest enrolments) → table
// Related: app/dashboard/tutor/lessons/page.tsx (Lesson Builder), app/courses/[slug]/page.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import type { CourseStatus } from "@prisma/client";
import { Hammer } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import EmptyState from "@/components/list/EmptyState";
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { primaryButton } from "@/components/templates/FormPage";
import { Chip } from "@/components/ui/Chip";

const STATUS: Record<CourseStatus, { label: string; bg: string; ink: string }> = {
  PUBLISHED: { label: "Published", bg: "#E9F5EE", ink: "#1F5C39" },
  DRAFT: { label: "Draft", bg: "#FCF5DD", ink: "#6B4E05" },
  ARCHIVED: { label: "Archived", bg: "#F3F1EC", ink: "#4A5260" },
};

export default async function TutorCoursesPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER") redirect("/dashboard");

  // Bounded: one tutor's own courses.
  const courses = await prisma.course.findMany({
    where: { teacherId: user.id },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      status: true,
      modules: { select: { _count: { select: { lessons: true } } } },
      enrollments: { select: { id: true, user: { select: { name: true } } }, orderBy: { enrolledAt: "desc" }, take: 3 },
      _count: { select: { enrollments: true, modules: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <ListPage
      eyebrow="Content"
      title="My Courses"
      description="Courses are an optional add-on; tutoring sessions are planned from each student's level."
      actions={
        <Link href="/dashboard/tutor/lessons" className={primaryButton}>
          <Hammer className="h-4 w-4" aria-hidden="true" />
          Build Lessons
        </Link>
      }
    >
      {courses.length === 0 ? (
        <EmptyState filtered={false} clearHref="/dashboard/tutor/courses" none="No courses yet." />
      ) : (
        <DataTable caption="Your courses" minWidth={760}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Course</th>
              <th scope="col" className={TH}>Status</th>
              <th scope="col" className={`${TH} text-right`}>Modules</th>
              <th scope="col" className={`${TH} text-right`}>Lessons</th>
              <th scope="col" className={`${TH} text-right`}>Students</th>
              <th scope="col" className={TH}>Latest enrolments</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => {
              const lessons = c.modules.reduce((n, m) => n + m._count.lessons, 0);
              const st = STATUS[c.status];
              const more = c._count.enrollments - c.enrollments.length;
              return (
                <tr key={c.id}>
                  <td className={TD}>
                    <Link href={`/courses/${c.slug}`} className="inline-flex min-h-11 items-center font-medium text-ink underline-offset-4 hover:underline dark:text-white">
                      {c.title}
                    </Link>
                    {c.description && <p className="line-clamp-2 max-w-md text-xs text-ink-2 dark:text-gray-300">{c.description}</p>}
                  </td>
                  <td className={TD}><Chip bg={st.bg} ink={st.ink}>{st.label}</Chip></td>
                  <td className={`${TD} text-right font-mono`}>{c._count.modules}</td>
                  <td className={`${TD} text-right font-mono`}>{lessons}</td>
                  <td className={`${TD} text-right font-mono`}>{c._count.enrollments}</td>
                  <td className={`${TD} text-ink-2 dark:text-gray-300`}>
                    {c.enrollments.length === 0 ? "None yet" : c.enrollments.map((e) => e.user.name).join(", ")}
                    {more > 0 && <span className="block text-xs">and {more} more</span>}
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
