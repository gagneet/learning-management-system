// @featuretrace:skill-map — Record a Starting Point Check or Listen-in Check for a student, and optionally place them from it.
// Layer: router
// Data flow: tutor check forms → POST /api/v1/skill-checks → gradeCheck → SkillCheckResult (+ placeFromCheck) → audit (centre-scoped; centre from the student, never the body)
// Related: lib/curriculum/check-results.ts
//          app/dashboard/tutor/students/[studentId]/checks/page.tsx
// Tests: tests/api/skill-checks.test.ts
import { NextRequest, NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { auditCreate } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { clientIp } from "@/lib/request-ip";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { isTutorsStudent } from "@/lib/tutor-student-access";
import { gradeCheck, placeFromCheck, startYear } from "@/lib/curriculum/check-results";

const bad = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

// POST /api/v1/skill-checks — { studentId, kind, subject?, year?, form?, code?, answers, place?, placeYear?, note? }
// The answers are marked here: the browser never holds a key.
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.STUDENT_PLACEMENT_CREATE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { user } = session;

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return bad("Send a JSON object");
  try {
    preventCentreIdInjection(body as Record<string, unknown>);
  } catch {
    return bad("centreId is set from the student, not the request");
  }
  const b = body as Record<string, unknown>;
  if (typeof b.studentId !== "string" || !b.studentId) return bad("studentId is required");

  const student = await prisma.user.findUnique({ where: { id: b.studentId }, select: { id: true, role: true, centerId: true } });
  // The same answer for "no such student" and "another centre's student": nothing leaks across centres.
  if (!student || student.role !== "STUDENT" || !student.centerId) return bad("Student not found", 404);
  if (user.role !== "SUPER_ADMIN" && student.centerId !== user.centerId) return bad("Student not found", 404);
  if (user.role === "TEACHER" && !(await isTutorsStudent(user.id, student.centerId, student.id))) return bad("Student not found", 404);

  const graded = gradeCheck(b);
  if (typeof graded === "string") return bad(graded);
  const note = typeof b.note === "string" && b.note.trim() ? b.note.trim().slice(0, 1000) : null;
  const wantsPlacement = b.place === true && graded.kind === "STARTING_POINT";
  let year = startYear(graded);
  if (wantsPlacement && b.placeYear !== undefined) {
    if (typeof b.placeYear !== "number" || !Number.isInteger(b.placeYear) || b.placeYear < 0 || b.placeYear > 10) return bad("placeYear must be a whole number from 0 to 10");
    year = b.placeYear;
  }
  const centreId = student.centerId;

  const saved = await prisma.$transaction(async (tx) => {
    const placement = wantsPlacement ? await placeFromCheck(tx, { studentId: student.id, centreId, placedById: user.id, result: graded, year }) : null;
    const row = await tx.skillCheckResult.create({
      data: {
        centreId, studentId: student.id, kind: graded.kind, code: graded.code, subject: graded.subject, yearLevel: graded.yearLevel,
        answers: graded.answers, score: graded.score, total: graded.total, percent: graded.percent,
        steps: graded.steps as unknown as Prisma.InputJsonValue, gaps: graded.gaps, recommendation: graded.recommendation,
        placementId: placement?.id ?? null, note, recordedById: user.id,
      },
      select: { id: true, createdAt: true },
    });
    return { row, placement };
  });

  await auditCreate(
    user.id, user.name ?? "", user.role as Role, "SkillCheckResult", saved.row.id,
    { code: graded.code, studentId: student.id, score: graded.score, total: graded.total, placementId: saved.placement?.id ?? null },
    centreId, clientIp(request),
  );
  return NextResponse.json({
    success: true,
    data: {
      id: saved.row.id, code: graded.code, score: graded.score, total: graded.total, percent: graded.percent, steps: graded.steps, gaps: graded.gaps,
      recommendation: graded.recommendation, startYear: startYear(graded),
      placed: saved.placement !== null, placedYear: saved.placement ? year : null,
      // Asked to place but the student already has a level in this subject: the result is saved, the level is unchanged.
      alreadyPlaced: wantsPlacement && saved.placement === null,
    },
  }, { status: 201 });
}
