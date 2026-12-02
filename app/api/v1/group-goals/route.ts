// @featuretrace:rewards — Group goals: staff set this week's shared target for a class (one per class per week).
// Layer: router
// Data flow: POST { classId, title, target } → GroupGoal (weekStart = this Monday) + audit (centre from session)
// Related: lib/rewards/group-goal.ts
//          lib/rewards/load.ts
// Tests: tests/api/tutor-stars.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { weekStart } from "@/lib/rewards/weekly-run";

const SETTERS = ["TEACHER", "CENTER_SUPERVISOR", "CENTER_ADMIN", "SUPER_ADMIN"];

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (!SETTERS.includes(user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  if ("centreId" in body || "centerId" in body) return NextResponse.json({ error: "centreId cannot be sent" }, { status: 400 });
  const classId = typeof body.classId === "string" ? body.classId : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const target = typeof body.target === "number" && Number.isInteger(body.target) ? body.target : 0;
  if (!classId || !title || title.length > 120 || target < 1 || target > 500) {
    return NextResponse.json({ error: "Give the class, a short title and a target from 1 to 500." }, { status: 400 });
  }
  const cls = await prisma.classCohort.findUnique({ where: { id: classId }, select: { id: true, centreId: true } });
  if (!cls || (user.role !== "SUPER_ADMIN" && cls.centreId !== user.centerId)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const week = weekStart(new Date());
  const goal = await prisma.groupGoal.upsert({
    where: { classId_weekStart: { classId, weekStart: week } },
    create: { centreId: cls.centreId, classId, title, target, weekStart: week, createdById: user.id },
    update: { title, target },
    select: { id: true, title: true, target: true, weekStart: true },
  });
  await createAuditLog({
    userId: user.id,
    userName: user.name ?? "",
    userRole: user.role as Role,
    action: "UPDATE",
    resourceType: "GroupGoal",
    resourceId: goal.id,
    afterState: { classId, title, target, weekStart: week.toISOString() },
    centreId: cls.centreId,
    ipAddress: clientIp(request),
  });
  return NextResponse.json(goal);
}
