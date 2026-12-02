// @featuretrace:p7-admin — Course lesson (template C): record header (course, module, tutor), the lesson plan, attached content.
// Layer: router
// Data flow: auth() → prisma.lesson (centre-scoped; students/parents: published + enrolled) → RecordHeader + LessonPlanPreview
// Related: app/courses/[slug]/page.tsx, components/lesson-plans/LessonPlanPreview.tsx
import Link from "next/link";
import { FileText } from "lucide-react";
import PageCrumb from "@/components/navigation/PageCrumb";
import { PageBody, RecordHeader, secondaryButton } from "@/components/templates";
import { Chip } from "@/components/ui/Chip";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import LessonPlanPreview from "@/components/lesson-plans/LessonPlanPreview";
import { lessonPlanFromSource } from "@/lib/lesson-plans";

const INTERNAL_PLAN_ROLES = ["TEACHER", "CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"];

interface LessonDetailPageProps {
  params: Promise<{
    slug: string;
    lessonId: string;
  }>;
}

export default async function LessonDetailPage({ params }: LessonDetailPageProps) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;
  const { slug, lessonId } = await params;

  const lesson = await prisma.lesson.findFirst({
    where: {
      id: lessonId,
      module: {
        course: {
          slug,
          ...(user.role === "SUPER_ADMIN" ? {} : { centerId: user.centerId }),
          // Lesson content is for enrolled learners (and their parents) only.
          ...(user.role === "STUDENT"
            ? { status: "PUBLISHED" as const, enrollments: { some: { userId: user.id } } }
            : user.role === "PARENT"
              ? { status: "PUBLISHED" as const, enrollments: { some: { user: { parentId: user.id } } } }
              : {}),
        },
      },
    },
    select: {
      id: true,
      title: true,
      description: true,
      contents: {
        select: {
          id: true,
          title: true,
          type: true,
        },
      },
      module: {
        select: {
          id: true,
          title: true,
          course: {
            select: {
              id: true,
              slug: true,
              title: true,
              description: true,
              teacher: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      },
      plan: true,
    },
  });

  if (!lesson) {
    notFound();
  }

  const plan = lessonPlanFromSource(lesson.plan);

  const staff = INTERNAL_PLAN_ROLES.includes(user.role);

  return (
    <PageBody audience={user.role === "STUDENT" ? "student" : "staff"}>
      <PageCrumb href={`/courses/${lesson.module.course.slug}`} label={lesson.module.course.title} />
      <RecordHeader
        name={lesson.title}
        eyebrow={lesson.module.course.title}
        icon={<FileText className="h-6 w-6" />}
        meta={`${lesson.module.title} · ${lesson.module.course.teacher.name} · ${lesson.contents.length} content item${lesson.contents.length === 1 ? "" : "s"}`}
        actions={
          staff ? (
            <Link href="/dashboard/tutor/lessons" className={secondaryButton}>
              Open lesson builder
            </Link>
          ) : undefined
        }
      />

      <LessonPlanPreview lessonTitle={lesson.title} lessonDescription={lesson.description} moduleTitle={lesson.module.title} plan={plan} showTeacherNotes={staff} />

      {lesson.contents.length > 0 ? (
        <section aria-labelledby="content-title" className="rounded-card border border-line bg-white px-5 py-5 dark:border-gray-700 dark:bg-gray-800">
          <h2 id="content-title" className="text-lg font-semibold text-ink dark:text-white">
            Attached content
          </h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {lesson.contents.map((content) => (
              <li key={content.id} className="flex items-center justify-between gap-3 rounded-[12px] border border-line-soft px-4 py-3 dark:border-gray-700">
                <span className="font-medium text-ink dark:text-white">{content.title}</span>
                <Chip>{content.type.charAt(0) + content.type.slice(1).toLowerCase()}</Chip>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </PageBody>
  );
}
