// @featuretrace:tutor-student-scope — Award redemptions in the catalogue: staff see the students studentReadWhere allows (AUD-logic-3).
// Layer: router
// Data flow: GET /api/v1/awards?includeRedemptions=true → studentReadWhere → AwardRedemption (centre-scoped)
// Tests: tests/api/tutor-student-scope.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { AwardType, type Prisma, type Role } from "@prisma/client";
import { studentReadWhere } from "@/lib/tutor-student-access";
import { auditCreate } from "@/lib/audit";
import { isOneOf } from "@/lib/academic/route-helpers";

// GET /api/v1/awards - List awards (catalog + student redemptions)
export async function GET(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { searchParams } = new URL(request.url);

  const awardType = searchParams.get("awardType");
  const isActive = searchParams.get("isActive");
  const studentId = searchParams.get("studentId");
  const includeRedemptions = searchParams.get("includeRedemptions");

  try {
    // Build where clause
    const where: Prisma.AwardWhereInput = {};

    // Filter by centre (except SUPER_ADMIN)
    if (user.role !== "SUPER_ADMIN") {
      where.centreId = user.centerId;
    }

    // Apply filters
    if (awardType) {
      if (!isOneOf(AwardType, awardType)) {
        return NextResponse.json({ error: "Invalid awardType" }, { status: 400 });
      }
      where.awardType = awardType;
    }

    // Redemption visibility: students see their own, parents their children's, staff the students studentReadWhere
    // allows (a tutor only their own while the centre has that switch on, AUD-logic-3).
    let redemptionWhere: Prisma.AwardRedemptionWhereInput = {};
    if (user.role === "STUDENT") {
      redemptionWhere = { studentId: user.id };
    } else if (user.role === "PARENT") {
      const children = await prisma.user.findMany({ where: { parentId: user.id }, select: { id: true } });
      const childIds = children.map((c) => c.id);
      if (studentId && !childIds.includes(studentId)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      redemptionWhere = { studentId: studentId ?? { in: childIds } };
    } else if (includeRedemptions === "true") {
      redemptionWhere = { student: await studentReadWhere(user), ...(studentId && { studentId }) };
    }

    if (isActive !== null && isActive !== undefined) {
      where.isActive = isActive === "true";
    }

    // Default to active awards only for students/parents
    if (
      ["STUDENT", "PARENT"].includes(user.role) &&
      isActive === null
    ) {
      where.isActive = true;
    }

    const awards = await prisma.award.findMany({
      where,
      include: {
        centre: {
          select: {
            id: true,
            name: true,
          },
        },
        redemptions:
          includeRedemptions === "true"
            ? {
                where: redemptionWhere,
                include: {
                  student: {
                    select: {
                      id: true,
                      name: true,
                      email: true,
                    },
                  },
                },
                orderBy: {
                  redeemedAt: "desc",
                },
              }
            : false,
      },
      orderBy: [
        { awardType: "asc" },
        { xpCost: "asc" },
      ],
    });

    // If student is viewing, include their XP balance
    let studentXP = null;
    if (user.role === "STUDENT") {
      const gamProfile = await prisma.gamificationProfile.findUnique({
        where: { userId: user.id },
        select: { totalXP: true },
      });
      studentXP = gamProfile?.totalXP || 0;
    }

    return NextResponse.json({
      success: true,
      data: {
        awards,
        studentXP,
      },
    });
  } catch (error) {
    console.error("Error fetching awards:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch awards" },
      { status: 500 }
    );
  }
}

// POST /api/v1/awards - Create a new award
export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  // Only admins and teachers can create awards
  if (
    ![
      "SUPER_ADMIN",
      "CENTER_ADMIN",
      "CENTER_SUPERVISOR",
      "TEACHER",
    ].includes(user.role)
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      name,
      description,
      xpCost,
      awardType,
      imageUrl,
      stockQuantity,
      isActive,
    } = body;

    // Validation
    if (!name || !xpCost || !awardType) {
      return NextResponse.json(
        {
          success: false,
          error: "name, xpCost, and awardType are required",
        },
        { status: 400 }
      );
    }

    if (xpCost < 0) {
      return NextResponse.json(
        {
          success: false,
          error: "xpCost must be non-negative",
        },
        { status: 400 }
      );
    }

    // Verify valid awardType
    const validAwardTypes = ["GIFT", "STICKER", "COURSE_UNLOCK", "CUSTOM"];
    if (!validAwardTypes.includes(awardType)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid awardType. Must be one of: ${validAwardTypes.join(", ")}`,
        },
        { status: 400 }
      );
    }

    // Create award
    const award = await prisma.award.create({
      data: {
        name,
        description,
        xpCost,
        awardType,
        imageUrl,
        stockQuantity: stockQuantity !== undefined ? stockQuantity : null,
        isActive: isActive !== undefined ? isActive : true,
        centreId: user.centerId!,
      },
      include: {
        centre: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    await auditCreate(
      user.id, user.name ?? "", user.role as Role, "Award", award.id,
      { name: award.name, xpCost: award.xpCost, awardType: award.awardType, stockQuantity: award.stockQuantity },
      award.centreId,
      clientIp(request),
    );

    return NextResponse.json(
      {
        success: true,
        data: award,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating award:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create award" },
      { status: 500 }
    );
  }
}
