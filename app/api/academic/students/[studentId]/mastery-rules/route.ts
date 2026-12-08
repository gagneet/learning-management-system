// @featuretrace:mastery-rules — One student's pass mark and time factor: 50 % either side of the centre's (their tutor, centre leaders).
// Layer: router
// Data flow: tutor's student page → GET/PUT /api/academic/students/[studentId]/mastery-rules → AcademicProfile.masteryRules (centre-scoped)
// Related: lib/tutoring/mastery-rules.ts, components/tutoring/MasteryRulesForm.tsx, lib/tutor-student-access.ts
// Table: AcademicProfile
// Tests: tests/api/mastery-rules.test.ts
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import type { Session } from "next-auth";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { isTutorsStudent } from "@/lib/tutor-student-access";
import { parseOverrideInput, readOverride, studentBand, studentRules } from "@/lib/tutoring/mastery-rules";
import { centreMasteryRules } from "@/lib/tutoring/mastery-rules-db";

type Ctx = { params: Promise<{ studentId: string }> };
const LEADERS = new Set(["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"]);

/** The student's centre when this user may set their rules; otherwise the error response. */
async function access(session: Session | null, studentId: string): Promise<{ centreId: string } | NextResponse> {
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (user.role !== "TEACHER" && !LEADERS.has(user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const student = await prisma.user.findUnique({ where: { id: studentId }, select: { role: true, centerId: true } });
  if (!student || student.role !== "STUDENT" || !student.centerId || (user.role !== "SUPER_ADMIN" && student.centerId !== user.centerId)) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }
  if (user.role === "TEACHER" && !(await isTutorsStudent(user.id, student.centerId, studentId))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return { centreId: student.centerId };
}

async function state(centreId: string, studentId: string) {
  const [{ org, rules: centre }, profile] = await Promise.all([
    centreMasteryRules(centreId),
    prisma.academicProfile.findUnique({ where: { userId: studentId }, select: { masteryRules: true } }),
  ]);
  return { org, centre, band: studentBand(org, centre), override: readOverride(profile?.masteryRules ?? null) };
}

export async function GET(_request: NextRequest, { params }: Ctx): Promise<NextResponse> {
  const { studentId } = await params;
  const ok = await access(await auth(), studentId);
  if (ok instanceof NextResponse) return ok;
  const { org, centre, band, override } = await state(ok.centreId, studentId);
  return NextResponse.json({ centre, band, override, rules: studentRules(org, centre, override) });
}

export async function PUT(request: NextRequest, { params }: Ctx): Promise<NextResponse> {
  const { studentId } = await params;
  const session = await auth();
  const ok = await access(session, studentId);
  if (ok instanceof NextResponse) return ok;
  try {
    const { org, centre, band, override } = await state(ok.centreId, studentId);
    const parsed = parseOverrideInput(await request.json().catch(() => null), band);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const masteryRules = { ...parsed.value };
    await prisma.academicProfile.upsert({
      where: { userId: studentId },
      create: { userId: studentId, masteryRules },
      update: { masteryRules },
    });
    await auditUpdate(
      session!.user.id,
      session!.user.name ?? "Unknown",
      session!.user.role as Role,
      "AcademicProfile",
      studentId,
      { masteryRules: override },
      { masteryRules },
      ok.centreId,
      clientIp(request),
    );
    return NextResponse.json({ centre, band, override: masteryRules, rules: studentRules(org, centre, masteryRules) });
  } catch (error) {
    console.error("Error updating student mastery rules:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
