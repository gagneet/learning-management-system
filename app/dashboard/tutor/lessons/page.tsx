// @featuretrace:lesson-builder — Lesson Builder: my (or my centre's) courses → modules → lessons with plans and exercises.
// Layer: frontend
// Data flow: auth() → prisma.course (TEACHER: own; centre staff: centre; SUPER_ADMIN: all) → LessonBuilderClient
// Related: app/dashboard/tutor/lessons/LessonBuilderClient.tsx, app/api/lesson-builder/route.ts
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import LessonBuilderClient from "./LessonBuilderClient";
import { lessonPlanFromSource } from "@/lib/lesson-plans";

const LESSON_EDITOR_ROLES = ["TEACHER", "CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"];

export default async function TutorLessonsPage() {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (!LESSON_EDITOR_ROLES.includes(user.role)) {
    redirect("/dashboard");
  }

  const courseWhere =
    user.role === "SUPER_ADMIN"
      ? {}
      : user.role === "TEACHER"
        ? { centerId: user.centerId, teacherId: user.id }
        : { centerId: user.centerId };

  const courses = await prisma.course.findMany({
    where: courseWhere,
    select: {
      id: true,
      title: true,
      slug: true,
      modules: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          title: true,
          order: true,
          lessons: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              title: true,
              description: true,
              order: true,
              plan: true,
              exercises: { where: { isActive: true }, orderBy: { sequenceOrder: "asc" }, select: { id: true, title: true, exerciseType: true } },
            },
          },
        },
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
  });

  const serializedCourses = courses.map((course) => ({
    ...course,
    modules: course.modules.map((module) => ({
      ...module,
      lessons: module.lessons.map((lesson) => ({
        ...lesson,
        plan: lessonPlanFromSource(lesson.plan),
      })),
    })),
  }));

  return <LessonBuilderClient initialCourses={serializedCourses} />;
}
