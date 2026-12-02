// @featuretrace:student-pages — /dashboard/student/catchups/[id]: the student's own catch-up in the player frame, around the missed lesson's plan.
// Layer: frontend
// Data flow: auth() → CatchUpPackage (own, centre-scoped) + StudentSessionEnrollment.planItems for the missed session
//            → catchUpRows / catchUpResources → CatchUpPlayerView + StudentCatchUpActions
// Related: components/student-pages/CatchUpPlayerView.tsx, app/dashboard/student/catchups/[id]/StudentCatchUpActions.tsx
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studentContext } from "@/lib/student-context";
import { catchUpRows } from "@/lib/student-pages";
import { catchUpResources } from "@/components/catchups/transitions";
import { PageBody } from "@/components/templates";
import PageCrumb from "@/components/navigation/PageCrumb";
import CatchUpPlayerView from "@/components/student-pages/CatchUpPlayerView";
import StudentCatchUpActions from "./StudentCatchUpActions";

export default async function StudentCatchUpPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const { id } = await params;
  const pkg = await prisma.catchUpPackage.findFirst({
    where: { id, studentId: user.id, centreId: user.centerId ?? undefined },
    select: {
      id: true, status: true, dueDate: true, completedAt: true, notes: true, resources: true, sessionId: true,
      session: { select: { title: true, startTime: true } },
    },
  });
  if (!pkg) notFound();

  const [ctx, enrollment] = await Promise.all([
    studentContext(user),
    prisma.studentSessionEnrollment.findFirst({
      where: { sessionId: pkg.sessionId, studentId: user.id },
      select: {
        planItems: {
          select: { id: true, kind: true, title: true, plannedMinutes: true, exerciseId: true, exercise: { select: { title: true, isActive: true } } },
          orderBy: { order: "asc" },
        },
      },
    }),
  ]);
  const [row] = catchUpRows([pkg], new Date(), ctx.tz);
  const steps = (enrollment?.planItems ?? []).map((p) => ({
    id: p.id,
    kind: p.kind,
    title: p.exercise?.isActive ? p.exercise.title : p.title,
    minutes: p.plannedMinutes,
    exerciseId: p.exercise?.isActive ? p.exerciseId : null,
  }));

  return (
    <PageBody audience={ctx.audience} width="full" className="mx-auto w-full max-w-[1360px]">
      <PageCrumb label={pkg.session.title} />
      <CatchUpPlayerView
        row={row}
        status={pkg.status}
        steps={steps}
        notes={pkg.notes}
        resources={catchUpResources(pkg.resources)}
        actions={<StudentCatchUpActions id={pkg.id} status={pkg.status} />}
      />
    </PageBody>
  );
}
