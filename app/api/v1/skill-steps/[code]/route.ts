// @featuretrace:skill-map — Platform admin edits a step's title, goal, curriculum codes or on/off switch.
// Layer: router
// Data flow: admin Skill Map → PATCH /api/v1/skill-steps/[code] → validateStepEdit → SkillStep (+ the platform lessons' titles) → audit (global; SUPER_ADMIN only)
// Related: lib/curriculum/step-store.ts
//          app/admin/skill-map/page.tsx
// Tests: tests/api/skill-steps.test.ts
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { clientIp } from "@/lib/request-ip";
import { ALL_STEPS } from "@/lib/curriculum";
import { codeOf } from "@/lib/curriculum/skill-map";
import { validateStepEdit } from "@/lib/curriculum/step-store";
import { yearLabel } from "@/lib/curriculum/terms";

const bad = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

// PATCH /api/v1/skill-steps/:code — the Skill Map is platform curriculum, so only the platform admin may change it.
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (user.role !== "SUPER_ADMIN" || !hasPermission(session, Permissions.ASSESSMENT_LEVEL_MANAGE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { code } = await params;
  const step = ALL_STEPS.find((s) => codeOf(s) === code);
  if (!step) return bad("No such step", 404);

  const edit = validateStepEdit(step, await request.json().catch(() => null));
  if (typeof edit === "string") return bad(edit);

  const before = await prisma.skillStep.findUnique({ where: { code }, select: { id: true, title: true, goal: true, curriculumCodes: true, isActive: true } });
  if (!before) return bad("This step has not been seeded yet", 409);

  const after = await prisma.$transaction(async (tx) => {
    const row = await tx.skillStep.update({ where: { code }, data: edit, select: { id: true, title: true, goal: true, curriculumCodes: true, isActive: true } });
    // The platform lesson for a step carries its title and is planned only while the step is on. Centre lessons are the centre's own.
    // Only the fields this edit changed are written to the lesson.
    const lesson = {
      ...(edit.title !== undefined ? { title: `${yearLabel(step.year)} — ${row.title}` } : {}),
      ...(edit.isActive !== undefined ? { isActive: row.isActive } : {}),
      ...(edit.curriculumCodes !== undefined ? { curriculumCode: row.curriculumCodes[0] } : {}),
    };
    if (Object.keys(lesson).length > 0) await tx.ageAssessmentLesson.updateMany({ where: { skillStepId: row.id, centreId: null }, data: lesson });
    return row;
  });

  await auditUpdate(user.id, user.name ?? "", user.role as Role, "SkillStep", before.id, before, after, user.centerId ?? "PLATFORM", clientIp(request));
  return NextResponse.json({ success: true, data: { code, ...after } });
}
