// @featuretrace:tutor-student-scope — Award redemptions in the catalogue: staff see the students studentReadWhere allows (AUD-logic-3).
// @featuretrace:awards-catalogue — AUD-ui-3: list (escaped search) and add prizes; rbac REWARD_CATALOGUE_MANAGE, centre from the session.
// Layer: router
// Data flow: GET /api/v1/awards?includeRedemptions=true → studentReadWhere → AwardRedemption (centre-scoped)
//            POST → rbac REWARD_CATALOGUE_MANAGE → parseAward → Award (session centre) → audit (centre-scoped)
// Related: lib/rewards/catalogue.ts
// Tests: tests/api/tutor-student-scope.test.ts, tests/api/awards-catalogue.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { AwardType, type Prisma, type Role } from "@prisma/client";
import { studentReadWhere } from "@/lib/tutor-student-access";
import { auditCreate } from "@/lib/audit";
import { isOneOf } from "@/lib/academic/route-helpers";
import { hasPermission, Permissions } from "@/lib/rbac";
import { escapeLike } from "@/lib/list-params";
import { catalogueWhere, parseAward } from "@/lib/rewards/catalogue";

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
  const q = (searchParams.get("q") ?? "").trim().slice(0, 100);

  try {
    // Build where clause
    const where: Prisma.AwardWhereInput = catalogueWhere(user);
    if (q) where.name = { contains: escapeLike(q), mode: "insensitive" };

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

// POST /api/v1/awards - Add a prize to the caller's centre (AUD-ui-3)
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.REWARD_CATALOGUE_MANAGE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { user } = session;
  // The centre comes from the session only; a super admin must be working in a centre.
  if (!user.centerId) return NextResponse.json({ error: "Choose a centre first" }, { status: 400 });

  const parsed = parseAward(await request.json().catch(() => null), false);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const award = await prisma.award.create({
      data: { ...parsed.value, centreId: user.centerId },
    });
    await auditCreate(
      user.id, user.name ?? "", user.role as Role, "Award", award.id,
      { name: award.name, xpCost: award.xpCost, awardType: award.awardType, stockQuantity: award.stockQuantity },
      award.centreId,
      clientIp(request),
    );
    return NextResponse.json({ success: true, data: award }, { status: 201 });
  } catch (error) {
    console.error("Error creating award:", error);
    return NextResponse.json({ success: false, error: "Failed to create award" }, { status: 500 });
  }
}
