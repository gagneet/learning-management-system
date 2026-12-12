// @featuretrace:exercise-ownership — Student exercise player page; 404 unless the student's centre may use the exercise.
// @featuretrace:exercise-item-check — Lesson player route: answer keys stripped by publicQuestions, items checked server-side.
// Layer: frontend
// Data flow: student → /dashboard/student/exercises/[id] → canUseExercise → ExercisePlayer (centre-scoped)
// Related: lib/exercises.ts
// Tests: tests/api/exercise-ownership.test.ts
import { auth } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canUseExercise, EXERCISE_OWNER_SELECT, exerciseLessonTitle, publicQuestions } from "@/lib/exercises";
import { lessonPath, subjectName } from "@/lib/exercise-player";
import ExercisePlayer from "@/components/exercises/ExercisePlayer";
import { studentContext } from "@/lib/student-context";
import PageCrumb from "@/components/navigation/PageCrumb";

const LESSON_BACK = /^\/dashboard\/student\/assessment\/[\w-]+\/lesson\/[\w-]+$/;

export default async function ExercisePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ homework?: string; enrollment?: string; back?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const { id } = await params;
  const { homework, enrollment, back } = await searchParams;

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
      // The owner fields plus what the player's lesson path shows.
      ageLesson: {
        select: { ...EXERCISE_OWNER_SELECT.ageLesson.select, subject: true, assessmentAge: { select: { displayLabel: true } } },
      },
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
  // Opened from a level lesson: lead back there (only that route shape, never an arbitrary URL).
  const lessonBack = back && LESSON_BACK.test(back) ? back : null;

  const lastSubmitted = await prisma.exerciseAttempt.findFirst({
    where: { studentId: user.id, exerciseId: id, status: { not: "IN_PROGRESS" } },
    orderBy: { submittedAt: "desc" },
    select: { score: true, maxScore: true, status: true, submittedAt: true },
  });

  const lessonTitle = exerciseLessonTitle(exercise);
  const path = exercise.ageLesson
    ? lessonPath([subjectName(exercise.ageLesson.subject), `Level ${exercise.ageLesson.assessmentAge.displayLabel}`, lessonTitle])
    : lessonPath([lessonTitle === "Practice" ? null : lessonTitle, exercise.title]);

  return (
    <>
      <PageCrumb label={exercise.title} />
      <main id="main-content" className="scroll-mt-20 mx-auto w-full max-w-[1360px] px-4 pb-12 pt-8 sm:px-10">
        <ExercisePlayer
          path={path}
          exercise={{
            id: exercise.id,
            title: exercise.title,
            instructions: exercise.instructions,
            exerciseType: exercise.exerciseType,
            maxScore: exercise.maxScore,
            timeLimit: exercise.timeLimit,
            lessonTitle,
            questions: publicQuestions(exercise.questions),
          }}
          young={(await studentContext(user)).tier === "tier1"}
          homeworkAssignmentId={homeworkRow?.id}
          sessionEnrollmentId={ownEnrollment ? enrollment : undefined}
          backTo={
            sessionCrumb
              ? { href: sessionCrumb.href, label: "my session" }
              : lessonBack
                ? { href: lessonBack, label: "the lesson" }
                : undefined
          }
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
    </>
  );
}
