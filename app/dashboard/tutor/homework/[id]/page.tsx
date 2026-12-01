import { auth } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import Header from "@/components/Header";
import AttemptReview from "@/components/exercises/AttemptReview";
import { reviewAnswers } from "@/lib/exercises";
import HomeworkGradeForm from "./HomeworkGradeForm";

export default async function HomeworkGradePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!["TEACHER", "CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"].includes(user.role)) {
    redirect("/dashboard");
  }

  const { id } = await params;
  const homework = await prisma.homeworkAssignment.findUnique({
    where: { id },
    include: {
      student: { select: { name: true, centerId: true } },
      course: { select: { title: true } },
      exercise: { select: { title: true, maxScore: true } },
      attempts: {
        select: {
          id: true,
          status: true,
          score: true,
          maxScore: true,
          submittedAt: true,
          answers: true,
          exercise: { select: { title: true, exerciseType: true, questions: true, expectedAnswers: true } },
        },
        orderBy: { startedAt: "desc" },
      },
    },
  });
  // Same rule as the grading API (PATCH /api/v1/homework/[id]): centre staff; no centre fails closed.
  if (!homework || (user.role !== "SUPER_ADMIN" && (!user.centerId || homework.student.centerId !== user.centerId))) {
    notFound();
  }

  const maxScore = homework.totalMaxScore > 0 ? homework.totalMaxScore : homework.exercise.maxScore;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header user={{ name: user.name!, email: user.email!, role: user.role }} title="Grade Homework" />
      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <Link href="/dashboard/tutor/marking" className="text-blue-600 dark:text-blue-400 hover:underline text-sm">
          ← Back to Marking Queue
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mt-4 mb-1">{homework.exercise.title}</h1>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          {homework.student.name} · {homework.course?.title ?? "Tutoring"} · Status: {homework.status.replace(/_/g, " ")}
          {homework.submittedAt && ` · Submitted ${homework.submittedAt.toLocaleDateString()}`}
        </p>

        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">What the student answered</h2>
          <AttemptReview
            emptyText="The student hasn't submitted any answers for this homework."
            attempts={homework.attempts
              .filter((a) => a.status !== "IN_PROGRESS")
              .map((a) => ({
                id: a.id,
                exerciseTitle: a.exercise.title,
                score: a.score,
                maxScore: a.maxScore,
                submittedAt: a.submittedAt?.toISOString() ?? null,
                review: reviewAnswers(a.exercise, a.answers),
              }))}
          />
        </section>

        <HomeworkGradeForm
          homeworkId={homework.id}
          maxScore={maxScore}
          initialScore={homework.totalScore}
          initialFeedback={homework.feedback ?? ""}
          alreadyGraded={homework.status === "GRADED"}
        />
      </main>
    </div>
  );
}
