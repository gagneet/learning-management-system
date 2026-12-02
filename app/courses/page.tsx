// @featuretrace:p7-admin — Courses (template B, card rows): the centre's courses; students see published ones with their progress.
// Layer: router
// Data flow: auth() → prisma.course (centre-scoped; students: published + own enrolment) → LinkCard grid
// Related: app/courses/[slug]/page.tsx, components/ui/Card.tsx
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { BookOpen } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ListPage } from "@/components/templates";
import { LinkCard } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { ProgressBar } from "@/components/ProgressBar";

export default async function CoursesPage() {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;
  const isStudent = user.role === "STUDENT";

  const where: Prisma.CourseWhereInput = { centerId: user.centerId };
  // Students only see published courses
  if (isStudent) where.status = "PUBLISHED";

  const courses = await prisma.course.findMany({
    where,
    include: {
      teacher: { select: { id: true, name: true } },
      _count: { select: { modules: true, enrollments: true } },
      enrollments: isStudent ? { where: { userId: user.id }, select: { id: true, progress: true } } : undefined,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <ListPage audience={isStudent ? "student" : "staff"} eyebrow={user.centerName} title="Courses" description={isStudent ? "Courses you can join, and the ones you're in." : "Courses at your centre. Drafts are visible to staff only."}>
      {courses.length === 0 ? (
        <p className="rounded-card border border-line bg-white px-6 py-10 text-center text-sm text-ink-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">No courses available yet. Check back soon.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => {
            const enrollment = isStudent ? course.enrollments?.[0] ?? null : null;
            return (
              <li key={course.id} className="flex">
                <LinkCard
                  className="flex w-full flex-col"
                  href={`/courses/${course.slug}`}
                  icon={<BookOpen className="h-5 w-5" />}
                  title={course.title}
                  badge={enrollment ? "Enrolled" : course.status !== "PUBLISHED" ? course.status.charAt(0) + course.status.slice(1).toLowerCase() : undefined}
                  description={<span className="line-clamp-3">{course.description || "No description yet."}</span>}
                >
                  <p className="mt-3 flex flex-wrap gap-1.5 text-xs text-ink-2 dark:text-gray-300">
                    <Chip>{course.teacher.name}</Chip>
                    <Chip>
                      {course._count.modules} module{course._count.modules === 1 ? "" : "s"}
                    </Chip>
                    <Chip>
                      {course._count.enrollments} student{course._count.enrollments === 1 ? "" : "s"}
                    </Chip>
                  </p>
                  {enrollment && (
                    <div className="mt-3">
                      <p className="mb-1 flex justify-between text-xs text-ink-2 dark:text-gray-300">
                        <span>Progress</span>
                        <span className="font-mono">{enrollment.progress.toFixed(0)}%</span>
                      </p>
                      <ProgressBar progress={enrollment.progress} color="bg-[var(--role,#0E7C86)]" />
                    </div>
                  )}
                </LinkCard>
              </li>
            );
          })}
        </ul>
      )}
    </ListPage>
  );
}
