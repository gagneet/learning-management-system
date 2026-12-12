import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { auditCreate, auditDelete } from "@/lib/audit";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { validateCentreAccess } from "@/lib/tenancy";
import { isUniqueViolation, tenancyErrorResponse } from "@/lib/academic/route-helpers";

class CapacityError extends Error {}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const { id } = await params;

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  if (!hasPermission(session, Permissions.CLASS_MANAGE_MEMBERS)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { studentId } = await request.json();

    if (!studentId || typeof studentId !== "string") {
      return NextResponse.json({ error: "studentId is required" }, { status: 400 });
    }

    const [classCohort, student] = await Promise.all([
      prisma.classCohort.findUnique({ where: { id }, select: { centreId: true } }),
      prisma.user.findUnique({ where: { id: studentId }, select: { centerId: true, role: true } }),
    ]);

    if (!classCohort) {
      return NextResponse.json({ error: "Class not found" }, { status: 404 });
    }

    validateCentreAccess(session, classCohort.centreId);

    if (!student || student.role !== "STUDENT" || student.centerId !== classCohort.centreId) {
      return NextResponse.json({ error: "Student not found in this centre" }, { status: 404 });
    }

    const membership = await prisma.$transaction(async (tx) => {
      // Atomic capacity check + increment
      const reserved = await tx.classCohort.updateMany({
        where: { id, currentEnrollment: { lt: prisma.classCohort.fields.maxCapacity } },
        data: { currentEnrollment: { increment: 1 } },
      });
      if (reserved.count === 0) throw new CapacityError();

      return tx.classMembership.create({
        data: {
          classId: id,
          studentId,
          centreId: classCohort.centreId,
        },
      });
    });

    await auditCreate(user.id, user.name ?? "", user.role as Role, "ClassMembership", membership.id, { classId: id, studentId }, classCohort.centreId, clientIp(request));
    return NextResponse.json({ success: true, data: membership });
  } catch (error) {
    if (error instanceof CapacityError) {
      return NextResponse.json({ error: "Class is at capacity" }, { status: 409 });
    }
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: "Student is already in this class" }, { status: 409 });
    }
    const tenancy = tenancyErrorResponse(error);
    if (tenancy) return tenancy;
    console.error("Error adding student to class:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const { id } = await params;

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  if (!hasPermission(session, Permissions.CLASS_MANAGE_MEMBERS)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const studentId = searchParams.get("studentId");

  if (!studentId) {
    return NextResponse.json({ error: "studentId is required" }, { status: 400 });
  }

  try {
    const classCohort = await prisma.classCohort.findUnique({
      where: { id },
      select: { centreId: true },
    });

    if (!classCohort) {
      return NextResponse.json({ error: "Class not found" }, { status: 404 });
    }

    validateCentreAccess(session, classCohort.centreId);

    const removed = await prisma.$transaction(async (tx) => {
      const deleted = await tx.classMembership.deleteMany({
        where: { classId: id, studentId },
      });
      if (deleted.count > 0) {
        await tx.classCohort.updateMany({
          where: { id, currentEnrollment: { gt: 0 } },
          data: { currentEnrollment: { decrement: 1 } },
        });
      }
      return deleted.count;
    });

    if (removed === 0) {
      return NextResponse.json({ error: "Membership not found" }, { status: 404 });
    }

    await auditDelete(user.id, user.name ?? "", user.role as Role, "ClassMembership", `${id}:${studentId}`, { classId: id, studentId }, classCohort.centreId, clientIp(request));
    return NextResponse.json({ success: true });
  } catch (error) {
    const tenancy = tenancyErrorResponse(error);
    if (tenancy) return tenancy;
    console.error("Error removing student from class:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
