// @featuretrace:exercise-ownership — Student exercise player page; 404 unless the student's centre may use the exercise.
// Layer: frontend
// Data flow: student → /dashboard/student/exercises/[id] → canUseExercise → ExercisePlayer (centre-scoped)
// Related: lib/exercises.ts
// Tests: tests/api/exercise-ownership.test.ts
import { auth } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Header from "@/components/Header";
import { canUseExercise, EXERCISE_OWNER_SELECT, exerciseLessonTitle, publicQuestions } from "@/lib/exercises";
import ExercisePlayer from "@/components/exercises/ExercisePlayer";

export default async function ExercisePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ homework?: string; enrollment?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const { id } = await params;
  const { homework, enrollment } = await searchParams;

  const exercise = await prisma.exercise.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      instructions: true,
      exerciseType: true,
      questions: true,
      maxScore: true,
      timeLimit: true,
      isActive: true,
      ...EXERCISE_OWNER_SELECT,
    },
  });
  if (!exercise || !exercise.isActive || !canUseExercise(user, exercise)) notFound();

  // Only link a homework that is the student's own and contains this exercise (start re-validates).
  const homeworkRow = homework
    ? await prisma.homeworkAssignment.findFirst({
        where: {
          id: homework,
          studentId: user.id,
          OR: [{ exerciseId: id }, { exercises: { some: { exerciseId: id } } }],
        },
        select: { id: true },
      })
    : null;

  // Opened from "My session": lead back there (only for the student's own enrolment).
  const ownEnrollment = enrollment
    ? await prisma.studentSessionEnrollment.findFirst({
        where: { id: enrollment, studentId: user.id },
        select: { sessionId: true },
      })
    : null;
  const sessionCrumb = ownEnrollment ? { label: "My session", href: `/dashboard/student/session/${ownEnrollment.sessionId}` } : null;

  const lastSubmitted = await prisma.exerciseAttempt.findFirst({
    where: { studentId: user.id, exerciseId: id, status: { not: "IN_PROGRESS" } },
    orderBy: { submittedAt: "desc" },
    select: { score: true, maxScore: true, status: true, submittedAt: true },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 flex flex-col">
      <Header
        user={{ name: user.name!, email: user.email!, role: user.role }}
        title={exercise.title}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard/student" },
          sessionCrumb ?? { label: "Homework", href: "/dashboard/student/homework" },
          { label: exercise.title },
        ]}
      />
      <main className="container mx-auto px-4 py-8 flex-1 max-w-3xl">
        <ExercisePlayer
          exercise={{
            id: exercise.id,
            title: exercise.title,
            instructions: exercise.instructions,
            exerciseType: exercise.exerciseType,
            maxScore: exercise.maxScore,
            timeLimit: exercise.timeLimit,
            lessonTitle: exerciseLessonTitle(exercise),
            questions: publicQuestions(exercise.questions),
          }}
          homeworkAssignmentId={homeworkRow?.id}
          sessionEnrollmentId={ownEnrollment ? enrollment : undefined}
          backTo={sessionCrumb ? { href: sessionCrumb.href, label: "my session" } : undefined}
          lastResult={
            lastSubmitted && {
              score: lastSubmitted.score,
              maxScore: lastSubmitted.maxScore,
              status: lastSubmitted.status,
              submittedAt: lastSubmitted.submittedAt?.toISOString() ?? null,
            }
          }
        />
      </main>
    </div>
  );
}
