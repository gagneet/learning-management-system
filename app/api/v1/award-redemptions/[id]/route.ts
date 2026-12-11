// @featuretrace:reward-redemptions — AUD-ui-2: the desk hands a prize out or turns it down (reject refunds the points once).
// Layer: router
// Data flow: PATCH → rbac REWARD_REDEMPTION_DECIDE → redemption in the caller's centre (else 404) → conditional PENDING flip
//            (+ refundXP, stock back on reject) + settle REDEMPTION_WAITING in one transaction → audit → tellFamily (centre-scoped)
// Related: lib/rewards/redemptions.ts
//          lib/gamification-utils.ts
//          app/dashboard/supervisor/rewards/page.tsx
// Tests: tests/api/award-redemptions.test.ts
// @featuretrace:tutor-student-scope — One redemption: staff outside studentReadWhere get 404 (AUD-logic-3).
// Layer: router
// Data flow: GET/PATCH /api/v1/award-redemptions/[id] → canReadStudent → AwardRedemption (centre-scoped)
// Tests: tests/api/tutor-student-scope.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import type { Role } from "@prisma/client";
import { auditApprove, auditReject } from "@/lib/audit";
import { refundXP } from "@/lib/gamification-utils";
import { hasPermission, Permissions } from "@/lib/rbac";
import { settleNotifications } from "@/lib/notifications-db";
import { parseDecision, tellFamily } from "@/lib/rewards/redemptions";
import { canReadStudent } from "@/lib/tutor-student-access";

// GET /api/v1/award-redemptions/:id - Get specific redemption
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: redemptionId } = await params;

  try {
    const redemption = await prisma.awardRedemption.findUnique({
      where: { id: redemptionId },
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
            centerId: true,
            parentId: true,
          },
        },
      },
    });

    if (!redemption) {
      return NextResponse.json(
        { success: false, error: "Redemption not found" },
        { status: 404 }
      );
    }

    // Authorization
    if (user.role === "STUDENT" && redemption.studentId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (user.role === "PARENT") {
      if (redemption.student.parentId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    if (
      user.role !== "SUPER_ADMIN" &&
      !["STUDENT", "PARENT"].includes(user.role)
    ) {
      if (redemption.student.centerId !== user.centerId || !(await canReadStudent(user, redemption.studentId))) {
        return NextResponse.json({ success: false, error: "Redemption not found" }, { status: 404 });
      }
    }

    return NextResponse.json({
      success: true,
      data: redemption,
    });
  } catch (error) {
    console.error("Error fetching redemption:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch redemption" },
      { status: 500 }
    );
  }
}

// PATCH /api/v1/award-redemptions/:id - Hand a prize out (FULFILLED) or turn it down (REJECTED, reason required)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.REWARD_REDEMPTION_DECIDE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { user } = session;
  const { id: redemptionId } = await params;

  const parsed = parseDecision(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
  const decision = parsed.value;

  const existing = await prisma.awardRedemption.findUnique({
    where: { id: redemptionId },
    select: {
      id: true, status: true, studentId: true, awardId: true, xpSpent: true,
      award: { select: { name: true } },
      student: { select: { name: true, centerId: true, parentId: true } },
    },
  });
  // Another centre's redemption is "not found": its existence is not told.
  // AUD-logic-3: nor one of a student the centre keeps from this tutor.
  if (!existing || (user.role !== "SUPER_ADMIN" && existing.student.centerId !== user.centerId) || !(await canReadStudent(user, existing.studentId))) {
    return NextResponse.json({ success: false, error: "Redemption not found" }, { status: 404 });
  }
  if (existing.status !== "PENDING") {
    return NextResponse.json({ success: false, error: `Already ${existing.status === "FULFILLED" ? "handed out" : "turned down"}` }, { status: 409 });
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Conditional flip: two deciders at once can't both decide.
      const { count } = await tx.awardRedemption.updateMany({
        where: { id: redemptionId, status: "PENDING" },
        data: { status: decision.status, fulfilledAt: decision.status === "FULFILLED" ? new Date() : null, notes: decision.notes },
      });
      if (count !== 1) throw new AlreadyProcessedError();
      if (decision.status === "REJECTED") {
        // The student gets back the spendable points they paid (lifetime points were never reduced), and the stock its item.
        await refundXP(existing.studentId, existing.xpSpent, "Award redemption rejected", redemptionId, tx);
        await tx.award.updateMany({
          where: { id: existing.awardId, stockQuantity: { not: null } },
          data: { stockQuantity: { increment: 1 } },
        });
      }
      await settleNotifications("REDEMPTION_WAITING", "redemptionId", [redemptionId], tx);
    });
  } catch (error) {
    if (error instanceof AlreadyProcessedError) {
      return NextResponse.json({ success: false, error: "Someone else decided this one first" }, { status: 409 });
    }
    console.error("Error deciding redemption:", error);
    return NextResponse.json({ success: false, error: "Failed to update redemption" }, { status: 500 });
  }

  const centreId = existing.student.centerId ?? user.centerId ?? "PLATFORM";
  const auditArgs = [
    user.id, user.name ?? "", user.role as Role, "AwardRedemption", redemptionId,
    { status: "PENDING" },
    { status: decision.status, awardId: existing.awardId, xpSpent: existing.xpSpent, notes: decision.notes },
    centreId,
    clientIp(request),
  ] as const;
  if (decision.status === "FULFILLED") await auditApprove(...auditArgs);
  else await auditReject(...auditArgs);
  await tellFamily(
    { id: redemptionId, studentId: existing.studentId, parentId: existing.student.parentId, studentName: existing.student.name ?? "Your child", awardName: existing.award.name, points: existing.xpSpent },
    decision,
  );

  return NextResponse.json({ success: true, data: { id: redemptionId, status: decision.status } });
}

class AlreadyProcessedError extends Error {}
