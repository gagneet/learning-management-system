// @featuretrace:p7-admin — Course (template C): record header (tutor, modules, lessons, progress), then modules with their lessons.
// Layer: router
// Data flow: auth() → prisma.course by slug (centre-scoped; learners/parents: published only) → RecordHeader + module cards
// Related: app/courses/page.tsx, app/courses/[slug]/lessons/[lessonId]/page.tsx, components/templates/RecordHeader.tsx
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProgressBar } from "@/components/ProgressBar";
import Link from "next/link";
import { BookOpen, CheckCircle2, Circle } from "lucide-react";
import { PageBody, RecordHeader } from "@/components/templates";
import { textLink } from "@/components/list/ListToolbar";
import { Chip } from "@/components/ui/Chip";

interface CoursePageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function CoursePage({ params }: CoursePageProps) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  // Await params in Next.js 16
  const { slug } = await params;

  // Fetch course with all details
  const course = await prisma.course.findFirst({
    where: {
      centerId: user.centerId,
      slug,
      // Learners and parents only see published courses; staff can preview drafts.
      ...(["STUDENT", "PARENT"].includes(user.role) ? { status: "PUBLISHED" as const } : {}),
    },
    include: {
      teacher: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      modules: {
        include: {
          lessons: {
            include: {
              contents: true,
              plan: {
                select: {
                  planType: true,
                  objectives: true,
                  estimatedDuration: true,
                },
              },
              _count: {
                select: {
                  progress: {
                    where: {
                      userId: user.id,
                      completed: true,
                    },
                  },
                },
              },
            },
            orderBy: {
              order: "asc",
            },
          },
        },
        orderBy: {
          order: "asc",
        },
      },
      enrollments: {
        where: {
          userId: user.id,
        },
      },
    },
  });

  if (!course) {
    notFound();
  }

  const isEnrolled = course.enrollments.length > 0;
  const enrollment = isEnrolled ? course.enrollments[0] : null;

  // Calculate total lessons and completed lessons
  const totalLessons = course.modules.reduce((acc, module) => acc + module.lessons.length, 0);
  const completedLessons = course.modules.reduce(
    (acc, module) => acc + module.lessons.reduce((sum, lesson) => sum + lesson._count.progress, 0),
    0
  );

  const learner = ["STUDENT", "PARENT"].includes(user.role);

  return (
    <PageBody audience={user.role === "STUDENT" ? "student" : "staff"}>
      <RecordHeader
        name={course.title}
        eyebrow="Course"
        icon={<BookOpen className="h-6 w-6" />}
        meta={`${course.teacher.name} · ${course.modules.length} module${course.modules.length === 1 ? "" : "s"} · ${totalLessons} lesson${totalLessons === 1 ? "" : "s"}`}
        chips={
          <>
            {course.status !== "PUBLISHED" && <Chip bg="#FCF5DD" ink="#6B4E05">{course.status.charAt(0) + course.status.slice(1).toLowerCase()}</Chip>}
            {enrollment && <Chip bg="#E1F2F1" ink="#0E6E78">Enrolled</Chip>}
          </>
        }
      />

      {course.description && <p className="max-w-[68ch] text-[15px] text-ink-2 dark:text-gray-300">{course.description}</p>}

      {enrollment && (
        <section aria-label="Your progress" className="rounded-card border border-line bg-white px-5 py-4 dark:border-gray-700 dark:bg-gray-800">
          <p className="mb-2 flex justify-between text-sm text-ink-2 dark:text-gray-300">
            <span>Your progress</span>
            <span>
              {completedLessons} / {totalLessons} lessons completed
            </span>
          </p>
          <ProgressBar progress={enrollment.progress} showLabel={true} height="h-3" color="bg-[var(--role,#0E7C86)]" labelClassName="min-w-[40px] font-mono text-sm text-ink dark:text-white" />
        </section>
      )}

      <section aria-labelledby="content-title" className="flex flex-col gap-4">
        <h2 id="content-title" className="text-lg font-semibold text-ink dark:text-white">
          Course content
        </h2>
        {course.modules.length === 0 ? (
          <p className="rounded-card border border-line bg-white px-6 py-8 text-center text-sm text-ink-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">No modules yet. Check back later.</p>
        ) : (
          course.modules.map((module, moduleIndex) => (
            <section key={module.id} aria-labelledby={`module-${module.id}`} className="overflow-hidden rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800">
              <div className="border-b border-line-soft bg-[#F6F4EF] px-5 py-3 dark:border-gray-700 dark:bg-gray-900">
                <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">Module {moduleIndex + 1}</p>
                <h3 id={`module-${module.id}`} className="text-base font-semibold text-ink dark:text-white">
                  {module.title}
                </h3>
                {module.description && <p className="mt-0.5 text-[13px] text-ink-2 dark:text-gray-300">{module.description}</p>}
              </div>
              <ol>
                {module.lessons.map((lesson, lessonIndex) => {
                  const isCompleted = lesson._count.progress > 0;
                  const Mark = isCompleted ? CheckCircle2 : Circle;
                  return (
                    <li key={lesson.id} className="flex flex-col gap-2 border-t border-line-soft px-5 py-3.5 first:border-t-0 dark:border-gray-700 sm:flex-row sm:items-center">
                      <Mark className={`h-5 w-5 shrink-0 ${isCompleted ? "text-need-ok dark:text-green-300" : "text-ink-3 dark:text-gray-500"}`} aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink dark:text-white">
                          Lesson {lessonIndex + 1}: {lesson.title}
                          {isCompleted && <span className="ml-2 text-xs font-normal text-need-ok dark:text-green-300">Completed</span>}
                        </p>
                        {lesson.description && <p className="mt-0.5 text-[13px] text-ink-2 dark:text-gray-300">{lesson.description}</p>}
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-2 dark:text-gray-300">
                          <span>{lesson.contents.length} content item{lesson.contents.length === 1 ? "" : "s"}</span>
                          {lesson.plan?.estimatedDuration ? <span>· {lesson.plan.estimatedDuration} min</span> : null}
                          {!learner &&
                            (lesson.plan ? (
                              <Chip bg="#E9F5EE" ink="#1F5C39">{lesson.plan.planType === "MATHEMATICS" ? "Mathematics lesson" : "Lesson plan ready"}</Chip>
                            ) : (
                              <Chip>Plan not authored</Chip>
                            ))}
                        </p>
                      </div>
                      <Link href={`/courses/${course.slug}/lessons/${lesson.id}`} className={textLink} aria-label={`Open lesson ${lessonIndex + 1}: ${lesson.title}`}>
                        Open lesson
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))
        )}
      </section>
    </PageBody>
  );
}
