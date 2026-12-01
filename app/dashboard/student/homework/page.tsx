import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { HomeworkTrackerClient } from "./HomeworkTrackerClient";
import { HOMEWORK_FILTERS, type StatusFilter } from "./filters";

export default async function HomeworkTrackerPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (user.role !== "STUDENT") {
    redirect("/dashboard");
  }

  const { status } = await searchParams;
  const statusFilter: StatusFilter = (HOMEWORK_FILTERS as readonly string[]).includes(status ?? "") ? (status as StatusFilter) : "ALL";

  // ponytail: one student's homework, filtered in the browser; move to skip/take if a student ever has hundreds.
  const homeworkAssignments = await prisma.homeworkAssignment.findMany({
    where: {
      studentId: user.id,
    },
    include: {
      course: {
        select: {
          title: true,
        },
      },
      exercise: {
        select: {
          id: true,
          title: true,
        },
      },
      exercises: {
        orderBy: { order: "asc" },
        select: { exerciseId: true, isCompleted: true, exercise: { select: { title: true } } },
      },
      assignedBy: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      dueDate: "asc",
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 flex flex-col">

      <main className="container mx-auto px-4 py-8 flex-1">
        <HomeworkTrackerClient homework={homeworkAssignments} statusFilter={statusFilter} />
      </main>
    </div>
  );
}
