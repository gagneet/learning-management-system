// @featuretrace:reward-redemptions — A student spends points on a prize (deductXP, keyed by the redemption); the desk is told.
// Layer: router
// Data flow: POST → rbac REWARD_REDEEM → prize shop open, student and prize in the caller's centre → stock + redemption + deductXP
//            in one transaction → audit → tellDesk, REDEMPTION_WAITING to the desk and the student's tutors (centre-scoped)
// Related: lib/gamification-utils.ts
//          lib/rewards/redemptions.ts
// Tests: tests/api/award-redemptions.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { tellDesk } from "@/lib/rewards/redemptions";
import { deductXP, InsufficientXPError } from "@/lib/gamification-utils";
import type { Role } from "@prisma/client";
import { auditCreate } from "@/lib/audit";
import { gamificationFor } from "@/lib/gamification-settings";

// POST /api/v1/awards/:id/redeem - Redeem an award
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  // Students spend their own points; a centre admin may redeem for a student at the desk.
  if (!hasPermission(session, Permissions.REWARD_REDEEM)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { user } = session;
  const { id: awardId } = await params;

  let body: { studentId?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    // Students may POST with no body; admins must send studentId (checked below).
  }

  const actualStudentId = user.role === "STUDENT" ? user.id : body.studentId;
  if (typeof actualStudentId !== "string" || !actualStudentId) {
    return badRequestResponse("studentId is required for admin redemptions");
  }

  let xpCost = 0;
  try {
    const award = await prisma.award.findUnique({
      where: { id: awardId },
      select: { id: true, name: true, xpCost: true, isActive: true, stockQuantity: true, centreId: true },
    });
    if (!award) return notFoundResponse("Award");
    // The prize shop is a centre opt-in (off by default); while closed, prizes do not exist for students.
    if (!(await gamificationFor(award.centreId)).prizeShop) return notFoundResponse("Award");
    if (!award.isActive) return badRequestResponse("Award is not currently available");
    xpCost = award.xpCost;

    const student = await prisma.user.findUnique({
      where: { id: actualStudentId },
      select: { id: true, name: true, role: true, centerId: true },
    });
    if (!student || student.role !== "STUDENT") return notFoundResponse("Student");

    if (user.role !== "SUPER_ADMIN" && student.centerId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (award.centreId !== student.centerId) {
      return badRequestResponse("Award not available in student's centre");
    }

    const redemption = await prisma.$transaction(async (tx) => {
      if (award.stockQuantity !== null) {
        const { count } = await tx.award.updateMany({
          where: { id: awardId, stockQuantity: { gt: 0 } },
          data: { stockQuantity: { decrement: 1 } },
        });
        if (count !== 1) throw new OutOfStockError();
      }

      const { id } = await tx.awardRedemption.create({
        data: { studentId: actualStudentId, awardId, xpSpent: award.xpCost },
        select: { id: true },
      });
      // Keyed by the redemption, so the same prize can be redeemed again later.
      await deductXP(actualStudentId, award.xpCost, `Redeemed award: ${award.name}`, "AWARD_REDEMPTION", tx, id);
      return tx.awardRedemption.findUniqueOrThrow({
        where: { id },
        include: {
          award: { select: { id: true, name: true, description: true, awardType: true, xpCost: true } },
          student: {
            select: { id: true, name: true, email: true, gamificationProfile: { select: { totalXP: true } } },
          },
        },
      });
    });

    await auditCreate(
      user.id, user.name ?? "", user.role as Role, "AwardRedemption", redemption.id,
      { studentId: actualStudentId, awardId, xpSpent: award.xpCost },
      award.centreId,
      clientIp(request),
    );
    await tellDesk({ id: redemption.id, centreId: award.centreId, studentId: actualStudentId, studentName: student.name ?? "A student", awardName: award.name, points: award.xpCost });

    return NextResponse.json(
      { success: true, data: redemption, message: `Successfully redeemed ${award.name}!` },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof InsufficientXPError) {
      return badRequestResponse(`Not enough points. This prize needs ${xpCost}.`);
    }
    if (error instanceof OutOfStockError) return badRequestResponse("Award is out of stock");
    console.error("Error redeeming award:", error);
    return errorResponse("Failed to redeem award");
  }
}

class OutOfStockError extends Error {}

const errorResponse = (error: string, status = 500) => NextResponse.json({ success: false, error }, { status });
const badRequestResponse = (error: string) => errorResponse(error, 400);
const notFoundResponse = (what: string) => errorResponse(`${what} not found`, 404);
