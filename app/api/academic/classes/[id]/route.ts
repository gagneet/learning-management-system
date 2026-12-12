import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { auditUpdate } from "@/lib/audit";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseGroupSizeInput } from "@/lib/tutoring/capacity";
import { loadTutoringSettings } from "@/lib/tutoring/session-capacity";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { validateCentreAccess } from "@/lib/tenancy";
import { parseDate, tenancyErrorResponse } from "@/lib/academic/route-helpers";
import { parseYearRange } from "@/lib/admin/class-years";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const { id } = await params;

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  if (!hasPermission(session, Permissions.CLASS_UPDATE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Load class first to check center access
    const classCohort = await prisma.classCohort.findUnique({
      where: { id },
      select: { centreId: true, gradeMin: true, gradeMax: true }
    });

    if (!classCohort) {
      return NextResponse.json({ error: "Class not found" }, { status: 404 });
    }

    validateCentreAccess(session, classCohort.centreId);

    const body = await request.json();
    const { name, subject, teacherId, startDate, endDate, maxCapacity, gradeMin, gradeMax } = body;

    if (teacherId !== undefined) {
      const teacher = await prisma.user.findUnique({
        where: { id: teacherId },
        select: { centerId: true, role: true },
      });
      if (!teacher || teacher.role !== "TEACHER" || teacher.centerId !== classCohort.centreId) {
        return NextResponse.json({ error: "The tutor must be a tutor in this class's centre" }, { status: 400 });
      }
    }

    // R2-12: From Year ≤ To Year, checked against the stored value when only one end changes
    const years =
      gradeMin === undefined && gradeMax === undefined
        ? null
        : parseYearRange(gradeMin === undefined ? classCohort.gradeMin : gradeMin, gradeMax === undefined ? classCohort.gradeMax : gradeMax);
    if (years && !years.ok) return NextResponse.json({ error: years.error }, { status: 400 });

    const parsedStart = startDate ? parseDate(startDate) : undefined;
    const parsedEnd = endDate ? parseDate(endDate) : undefined;
    if (parsedStart === null || parsedEnd === null) {
      return NextResponse.json({ error: "Invalid startDate or endDate" }, { status: 400 });
    }

    const groupSize =
      maxCapacity === undefined ? null : parseGroupSizeInput(maxCapacity, await loadTutoringSettings(prisma, classCohort.centreId));
    if (groupSize && !groupSize.ok) {
      return NextResponse.json({ error: groupSize.error }, { status: 400 });
    }

    const updatedClass = await prisma.classCohort.update({
      where: { id },
      data: {
        name,
        subject,
        teacherId,
        startDate: parsedStart,
        endDate: parsedEnd,
        maxCapacity: groupSize?.ok ? groupSize.value : undefined,
        gradeMin: years?.ok ? years.from : undefined,
        gradeMax: years?.ok ? years.to : undefined,
      },
    });

    await auditUpdate(user.id, user.name ?? "", user.role as Role, "ClassCohort", id, null,
      { name, subject, teacherId, maxCapacity: updatedClass.maxCapacity, gradeMin, gradeMax }, classCohort.centreId, clientIp(request));
    return NextResponse.json({ success: true, data: updatedClass });
  } catch (error) {
    const tenancy = tenancyErrorResponse(error);
    if (tenancy) return tenancy;
    console.error("Error updating class:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
