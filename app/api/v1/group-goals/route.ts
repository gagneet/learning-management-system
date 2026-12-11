// @featuretrace:group-goals — AUD-ui-6: a tutor sets this week's shared goal for one of their classes (one per class per centre week).
// Layer: router
// Data flow: POST { classId, title, target } → class in the session's centre (a tutor's own; not finished) → active members all
//            readable (studentReadWhere) → GroupGoal (weekStart = the centre's Monday) + audit (clientIp) + GROUP_GOAL_SET
//            to each student on create (centre-scoped)
// Related: lib/rewards/weekly-run.ts (centreWeek)
//          lib/rewards/load.ts
//          components/rewards/GroupGoalForm.tsx
//          app/dashboard/tutor/sessions/[id]/page.tsx
// Tests: tests/api/group-goals.test.ts
import { NextRequest, NextResponse } from "next/server";
import { Prisma, type Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { hasPermission, Permissions } from "@/lib/rbac";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { studentReadWhere } from "@/lib/tutor-student-access";
import { notifyAll } from "@/lib/notifications-db";
import { createNotification } from "@/lib/notifications";
import { centreWeek } from "@/lib/rewards/weekly-run";

const err = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return err("Unauthorized", 401);
  const { user } = session;
  if (!hasPermission(session, Permissions.GROUP_GOAL_SET) || !user.centerId) return err("Forbidden", 403);
  const centreId = user.centerId;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return err("Invalid body", 400);
  if ("centreId" in body || "centerId" in body) return err("centreId cannot be sent", 400);
  const classId = typeof body.classId === "string" ? body.classId : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const target = typeof body.target === "number" && Number.isInteger(body.target) ? body.target : 0;
  if (!classId || !title || title.length > 120 || target < 1 || target > 500) {
    return err("Give the class, a short title and a target from 1 to 500.", 400);
  }

  // A tutor's own class: they teach it, or run one of its sessions that isn't cancelled. Leaders: any class in the centre.
  const own: Prisma.ClassCohortWhereInput =
    user.role === "TEACHER" ? { OR: [{ teacherId: user.id }, { sessions: { some: { tutorId: user.id, status: { not: "CANCELLED" } } } }] } : {};
  const cls = await prisma.classCohort.findFirst({
    where: { id: classId, centreId, ...own },
    select: {
      id: true,
      name: true,
      status: true,
      isActive: true,
      members: { where: { status: "ACTIVE", student: { deactivatedAt: null } }, select: { studentId: true } },
    },
  });
  if (!cls) return err("Not found", 404);
  if (cls.status !== "ACTIVE" || !cls.isActive) return err("This class has finished.", 409);
  const studentIds = cls.members.map((m) => m.studentId);
  if (studentIds.length === 0) return err("This class has no students yet.", 400);
  const readable = await prisma.user.count({ where: { AND: [await studentReadWhere(user), { id: { in: studentIds } }] } });
  if (readable !== studentIds.length) return err("Some students in this class aren't yours to see, so you can't set its goal.", 403);

  const week = centreWeek(new Date(), await centreTimezone(centreId));
  const before = await prisma.groupGoal.findUnique({
    where: { classId_weekStart: { classId, weekStart: week.key } },
    select: { id: true, title: true, target: true },
  });
  const select = { id: true, title: true, target: true, weekStart: true } as const;
  // Two first saves at once: the unique (class, week) key lets one win; the other is told to reload, nothing doubled.
  const goal = before
    ? await prisma.groupGoal.update({ where: { id: before.id }, data: { title, target }, select })
    : await prisma.groupGoal
        .create({ data: { centreId, classId, title, target, weekStart: week.key, createdById: user.id }, select })
        .catch((e: unknown) => {
          if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return null;
          throw e;
        });
  if (!goal) return err("Someone set this week's goal just now. Reload to see it.", 409);

  await createAuditLog({
    userId: user.id,
    userName: user.name ?? "",
    userRole: user.role as Role,
    action: before ? "UPDATE" : "CREATE",
    resourceType: "GroupGoal",
    resourceId: goal.id,
    beforeState: before ? { title: before.title, target: before.target } : undefined,
    afterState: { classId, title, target, weekStart: week.key.toISOString() },
    centreId,
    ipAddress: clientIp(request),
  });
  // Told once, when the week's goal is first set; an edit shows on their Home without another notice. Parents aren't told.
  if (!before) {
    const data = { tutorName: user.name ?? "Your tutor", className: cls.name, title, target, groupGoalId: goal.id };
    await notifyAll(studentIds.map((id) => createNotification("GROUP_GOAL_SET", id, data)));
  }
  return NextResponse.json(goal, { status: before ? 200 : 201 });
}
