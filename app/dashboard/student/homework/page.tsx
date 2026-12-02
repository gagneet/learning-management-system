// @featuretrace:student-pages — /dashboard/student/homework: the student's own homework, To do / Marked (?status=GRADED).
// Layer: frontend
// Data flow: auth() → studentContext (tier, zone) → prisma.homeworkAssignment (own, centre-scoped) → homeworkRows → HomeworkView
// Related: components/student-pages/HomeworkView.tsx
//          lib/student-home.ts (homeworkRows), lib/student-pages.ts (homeworkTab, nextExerciseId)
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studentContext } from "@/lib/student-context";
import { homeworkRows } from "@/lib/student-home";
import { homeworkTab, homeworkTabCounts, isMarked, nextExerciseId } from "@/lib/student-pages";
import HomeworkView, { type HomeworkViewRow } from "@/components/student-pages/HomeworkView";

export default async function HomeworkPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const { status } = await searchParams;
  const tab = homeworkTab(status);
  const now = new Date();
  const [ctx, homework] = await Promise.all([
    studentContext(user, now),
    // ponytail: one student's homework, split in memory; move to skip/take if a student ever has hundreds.
    prisma.homeworkAssignment.findMany({
      where: { studentId: user.id, centreId: user.centerId ?? undefined },
      select: {
        id: true, status: true, dueDate: true, totalScore: true, totalMaxScore: true, feedback: true,
        exercise: { select: { id: true, title: true } },
        course: { select: { title: true } },
        assignedBy: { select: { name: true } },
        exercises: { orderBy: { order: "asc" }, select: { exerciseId: true, isCompleted: true } },
      },
      orderBy: { dueDate: "asc" },
    }),
  ]);

  const byId = new Map(homework.map((h) => [h.id, h]));
  const rows: HomeworkViewRow[] = homeworkRows(homework, now, ctx.tz)
    .filter((r) => (tab === "marked") === isMarked(byId.get(r.id)!.status))
    .map((r) => {
      const h = byId.get(r.id)!;
      const marked = isMarked(h.status);
      return {
        ...r,
        href: `/dashboard/student/exercises/${nextExerciseId(h)}?homework=${h.id}`,
        feedback: marked ? h.feedback : null,
        actionLabel: marked ? "see feedback" : !r.open ? "handed in" : r.progressText === "Not started" ? "start" : "continue",
      };
    });

  return <HomeworkView audience={ctx.audience} tab={tab} counts={homeworkTabCounts(homework)} rows={rows} />;
}
