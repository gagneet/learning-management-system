// @featuretrace:student-pages — /dashboard/student/goals: the student's own goals; ages 14+ can add one, younger see tutor-set goals.
// Layer: frontend
// Data flow: auth() → studentContext (tier, zone) → prisma.studentGoal (own) → goalRows → GoalsView (+ NewGoalForm for 14+)
// Related: components/student-pages/GoalsView.tsx, app/dashboard/student/goals/NewGoalForm.tsx, lib/student-pages.ts
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studentContext } from "@/lib/student-context";
import { canCreateGoals, goalRows } from "@/lib/student-pages";
import GoalsView from "@/components/student-pages/GoalsView";
import NewGoalForm from "./NewGoalForm";
import GoalActions from "./GoalActions";
import { dayKeyInZone } from "@/lib/academic/timezone";

export default async function GoalsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const now = new Date();
  const [ctx, goals] = await Promise.all([
    studentContext(user, now),
    prisma.studentGoal.findMany({
      where: { studentId: user.id },
      select: { id: true, goalText: true, category: true, targetDate: true, isAchieved: true, achievedAt: true },
    }),
  ]);
  const canCreate = canCreateGoals(ctx.tier);
  const todayKey = dayKeyInZone(now, ctx.tz);

  return (
    <GoalsView
      audience={ctx.audience}
      canCreate={canCreate}
      goals={goalRows(goals, now, ctx.tz)}
      form={canCreate ? <NewGoalForm studentId={user.id} todayKey={todayKey} /> : undefined}
      actions={(g) => <GoalActions id={g.id} text={g.text} achieved={g.achieved} targetKey={g.targetKey} todayKey={todayKey} canEdit={canCreate} />}
    />
  );
}
