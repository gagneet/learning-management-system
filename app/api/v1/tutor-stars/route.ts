// @featuretrace:rewards — Tutor stars: staff give one (reason + optional note), students/parents/staff read them.
// Layer: router
// Data flow: POST → validateStar → TutorStar (+ capped TUTOR_RECOGNITION XP when rewards are on) + audit; GET ?studentId → stars (own / child / centre staff)
// Related: lib/rewards/stars.ts
//          lib/rewards/load.ts
// Tests: tests/api/tutor-stars.test.ts
// @featuretrace:tutor-student-scope — Stars: staff outside studentReadWhere get 404 (AUD-logic-3).
// Layer: router
// Data flow: GET/POST /api/v1/tutor-stars → canReadStudent → TutorStar (centre-scoped)
// Tests: tests/api/tutor-student-scope.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { awardXP } from "@/lib/gamification-utils";
import { gamificationFor } from "@/lib/gamification-settings";
import { XP_AWARDS } from "@/lib/config/gamification";
import { starLabel, validateStar } from "@/lib/rewards/stars";
import { starsForStudent } from "@/lib/rewards/load";
import { canReadStudent } from "@/lib/tutor-student-access";

const GIVERS = ["TEACHER", "CENTER_SUPERVISOR", "CENTER_ADMIN", "SUPER_ADMIN"];
const STAFF = [...GIVERS, "ASSESSOR"];

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (!GIVERS.includes(user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  if ("centreId" in body || "centerId" in body) return NextResponse.json({ error: "centreId cannot be sent" }, { status: 400 });
  const v = validateStar(body);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  const student = await prisma.user.findUnique({ where: { id: v.value.studentId }, select: { id: true, role: true, centerId: true } });
  // Another centre's student is "not found", never "forbidden" (don't reveal it exists).
  if (!student || student.role !== "STUDENT" || (user.role !== "SUPER_ADMIN" && student.centerId !== user.centerId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  // AUD-logic-3: nor a student the centre keeps from this tutor.
  if (!(await canReadStudent(user, student.id))) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const star = await prisma.tutorStar.create({
    data: { centreId: student.centerId, studentId: student.id, tutorId: user.id, sessionId: v.value.sessionId, reason: v.value.reason, note: v.value.note },
    select: { id: true, reason: true, note: true, createdAt: true },
  });
  if ((await gamificationFor(student.centerId)).enabled) {
    await awardXP(student.id, XP_AWARDS.TUTOR_STAR, `Tutor star: ${starLabel(star.reason)}`, "TUTOR_RECOGNITION", undefined, star.id);
  }
  await createAuditLog({
    userId: user.id,
    userName: user.name ?? "",
    userRole: user.role as Role,
    action: "CREATE",
    resourceType: "TutorStar",
    resourceId: star.id,
    afterState: { studentId: student.id, reason: star.reason, sessionId: v.value.sessionId },
    centreId: student.centerId,
    ipAddress: clientIp(request),
  });
  return NextResponse.json({ ...star, label: starLabel(star.reason) }, { status: 201 });
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  const studentId = request.nextUrl.searchParams.get("studentId") ?? (user.role === "STUDENT" ? user.id : "");
  if (!studentId) return NextResponse.json({ error: "studentId is required" }, { status: 400 });

  const student = await prisma.user.findUnique({ where: { id: studentId }, select: { role: true, centerId: true, parentId: true } });
  const allowed =
    !!student &&
    student.role === "STUDENT" &&
    ((user.role === "STUDENT" && user.id === studentId) ||
      (user.role === "PARENT" && student.parentId === user.id) ||
      (STAFF.includes(user.role) && (user.role === "SUPER_ADMIN" || student.centerId === user.centerId)));
  if (!allowed || !(await canReadStudent(user, studentId))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(await starsForStudent(studentId, 20));
}
