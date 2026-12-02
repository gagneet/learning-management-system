// @featuretrace:student-pages — /dashboard/student/catchups: the student's own catch-ups; ages 9+ see them as "repair your week".
// Layer: frontend
// Data flow: auth() → studentContext (tier, zone) → CatchUpPackage + AttendanceRecord (own, centre-scoped)
//            → catchUpRows / weeklyRun → CatchUpsView
// Related: components/student-pages/CatchUpsView.tsx, lib/student-pages.ts, lib/student-home.ts (weeklyRun)
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studentContext } from "@/lib/student-context";
import { catchUpRows } from "@/lib/student-pages";
import { weeklyRun } from "@/lib/student-home";
import CatchUpsView from "@/components/student-pages/CatchUpsView";

const WEEKS = 6;

export default async function StudentCatchupsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const now = new Date();
  const centreId = user.centerId ?? undefined;
  const ctx = await studentContext(user, now);
  const [catchups, attendance] = await Promise.all([
    prisma.catchUpPackage.findMany({
      where: { studentId: user.id, centreId },
      select: { id: true, status: true, dueDate: true, completedAt: true, session: { select: { title: true, startTime: true } } },
      orderBy: { dueDate: "asc" },
    }),
    ctx.tier === "tier1"
      ? Promise.resolve([])
      : prisma.attendanceRecord.findMany({
          where: { studentId: user.id, centreId, session: { startTime: { gte: new Date(now.getTime() - WEEKS * 7 * 86_400_000), lte: now } } },
          select: { status: true, session: { select: { startTime: true } }, catchUpPackage: { select: { status: true } } },
        }),
  ]);

  const run =
    ctx.tier === "tier1"
      ? null
      : weeklyRun(attendance.map((a) => ({ status: a.status, sessionStart: a.session.startTime, catchUpStatus: a.catchUpPackage?.status ?? null })), now, WEEKS);

  return <CatchUpsView audience={ctx.audience} rows={catchUpRows(catchups, now, ctx.tz)} run={run} />;
}
