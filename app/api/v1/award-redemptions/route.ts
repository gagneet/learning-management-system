// @featuretrace:tutor-student-scope — Redemptions list: staff see the students studentReadWhere allows (AUD-logic-3).
// Layer: router
// Data flow: GET /api/v1/award-redemptions → studentReadWhere / canReadStudent → AwardRedemption (centre-scoped)
// Tests: tests/api/tutor-student-scope.test.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import type { Prisma } from "@prisma/client";
import { canReadStudent, studentReadWhere } from "@/lib/tutor-student-access";
import { hasPermission, Permissions } from "@/lib/rbac";

// GET /api/v1/award-redemptions - List award redemptions
export async function GET(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { searchParams } = new URL(request.url);

  const studentId = searchParams.get("studentId");
  const awardId = searchParams.get("awardId");
  const fulfilled = searchParams.get("fulfilled");

  try {
    // Build where clause based on role and filters
    const where: Prisma.AwardRedemptionWhereInput = {};
    let childIds: string[] = [];

    // Authorization
    if (user.role === "STUDENT") {
      where.studentId = user.id;
    } else if (user.role === "PARENT") {
      // Parents can see their children's redemptions
      const children = await prisma.user.findMany({
        where: { parentId: user.id },
        select: { id: true },
      });

      childIds = children.map((child) => child.id);
      where.studentId = { in: childIds };
    } else if (!hasPermission(session, Permissions.REWARD_REDEMPTION_DECIDE)) {
      // #237 review: like GET [id], only prize deciders read the centre's redemptions (not assessors or finance admins).
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    } else if (user.role !== "SUPER_ADMIN") {
      // Staff: their centre; a tutor only their own students while the centre has that switch on (AUD-logic-3).
      where.student = await studentReadWhere(user);
      if (studentId && !(await canReadStudent(user, studentId))) {
        return NextResponse.json({ error: "Student not found" }, { status: 404 });
      }
    }

    // Apply filters
    if (studentId) {
      if (user.role === "STUDENT" && studentId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (user.role === "PARENT" && !childIds.includes(studentId)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      where.studentId = studentId;
    }

    if (awardId) {
      where.awardId = awardId;
    }

    if (fulfilled === "true") {
      where.fulfilledAt = { not: null };
    } else if (fulfilled === "false") {
      where.fulfilledAt = null;
    }

    const redemptions = await prisma.awardRedemption.findMany({
      where,
      include: {
        award: {
          select: {
            id: true,
            name: true,
            description: true,
            awardType: true,
            xpCost: true,
          },
        },
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: [
        { fulfilledAt: "asc" }, // Unfulfilled first (nulls first)
        { redeemedAt: "desc" }, // Most recent first
      ],
    });

    return NextResponse.json({
      success: true,
      data: redemptions,
    });
  } catch (error) {
    console.error("Error fetching award redemptions:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch award redemptions" },
      { status: 500 }
    );
  }
}
