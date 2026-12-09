// @featuretrace:admin-screens — R2-12: change a course's status (Draft / Published / Archived); publishing needs a lesson.
// Layer: router
// Data flow: PATCH { status } → auth (super admin / centre admin) → course in the viewer's centre → publishBlock → update + audit (centre-scoped)
// Related: lib/admin/course-publish.ts, app/admin/courses/CourseStatusButton.tsx, app/admin/courses/page.tsx
// Tests: tests/api/admin-screens.test.ts
import { NextRequest, NextResponse } from "next/server";
import { CourseStatus, type Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { preventCentreIdInjection, validateCentreAccess } from "@/lib/tenancy";
import { tenancyErrorResponse } from "@/lib/academic/route-helpers";
import { publishBlock } from "@/lib/admin/course-publish";

const ROLES = ["SUPER_ADMIN", "CENTER_ADMIN"];

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (!ROLES.includes(user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = (await request.json().catch(() => ({}))) as { status?: unknown };
    preventCentreIdInjection(body);
    const status = body.status;
    if (typeof status !== "string" || !(Object.values(CourseStatus) as string[]).includes(status)) {
      return NextResponse.json({ error: "status must be DRAFT, PUBLISHED or ARCHIVED" }, { status: 400 });
    }
    const course = await prisma.course.findUnique({ where: { id }, select: { id: true, centerId: true, status: true, title: true } });
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
    validateCentreAccess(session, course.centerId);

    const block = publishBlock(status, await prisma.lesson.count({ where: { module: { courseId: id } } }));
    if (block) return NextResponse.json({ error: block }, { status: 400 });

    const updated = await prisma.course.update({ where: { id }, data: { status: status as CourseStatus } });
    await auditUpdate(user.id, user.name ?? "", user.role as Role, "Course", id, { status: course.status }, { status }, course.centerId, clientIp(request));
    return NextResponse.json({ success: true, data: { id: updated.id, status: updated.status } });
  } catch (error) {
    const tenancy = tenancyErrorResponse(error);
    if (tenancy) return tenancy;
    console.error("Error updating course status:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
