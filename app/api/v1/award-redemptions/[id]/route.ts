import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import type { Role } from "@prisma/client";
import { auditApprove, auditReject, auditUpdate } from "@/lib/audit";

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
      if (redemption.student.centerId !== user.centerId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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

// PATCH /api/v1/award-redemptions/:id - Update redemption (fulfill or add notes)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: redemptionId } = await params;

  // Only admins and teachers can update redemptions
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
    const { fulfilled, notes } = body;
    // `fulfilled: true` is the legacy spelling of status FULFILLED
    const status = body.status ?? (fulfilled === true ? "FULFILLED" : undefined);
    if (status !== undefined && status !== "FULFILLED" && status !== "REJECTED") {
      return NextResponse.json({ success: false, error: "status must be FULFILLED or REJECTED" }, { status: 400 });
    }

    const existing = await prisma.awardRedemption.findUnique({
      where: { id: redemptionId },
      include: { student: { select: { id: true, centerId: true } } },
    });

    if (!existing) {
      return NextResponse.json({ success: false, error: "Redemption not found" }, { status: 404 });
    }

    if (user.role !== "SUPER_ADMIN" && existing.student.centerId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (status !== undefined && existing.status !== "PENDING") {
      return NextResponse.json(
        { success: false, error: `Redemption is already ${existing.status}` },
        { status: 409 }
      );
    }

    const redemption = await prisma.$transaction(async (tx) => {
      if (status !== undefined) {
        // Conditional flip: concurrent requests can't fulfil/reject twice.
        const { count } = await tx.awardRedemption.updateMany({
          where: { id: redemptionId, status: "PENDING" },
          data: { status, fulfilledAt: status === "FULFILLED" ? new Date() : null },
        });
        if (count !== 1) throw new AlreadyProcessedError();

        if (status === "REJECTED") {
          // Refund spendable XP (lifetime xp/level were never reduced) and restore stock.
          await tx.gamificationProfile.update({
            where: { userId: existing.studentId },
            data: { totalXP: { increment: existing.xpSpent } },
          });
          await tx.xPTransaction.create({
            data: {
              userId: existing.studentId,
              amount: existing.xpSpent,
              source: "AWARD_REFUND",
              sourceId: existing.awardId,
              description: "Award redemption rejected",
            },
          });
          await tx.award.updateMany({
            where: { id: existing.awardId, stockQuantity: { not: null } },
            data: { stockQuantity: { increment: 1 } },
          });
        }
      }

      return tx.awardRedemption.update({
        where: { id: redemptionId },
        data: notes !== undefined ? { notes } : {},
        include: {
          award: { select: { id: true, name: true, description: true, awardType: true, xpCost: true } },
          student: {
            select: { id: true, name: true, email: true, gamificationProfile: { select: { totalXP: true } } },
          },
        },
      });
    });

    const auditArgs = [
      user.id, user.name ?? "", user.role as Role, "AwardRedemption", redemptionId,
      { status: existing.status },
      { status: redemption.status, awardId: existing.awardId, xpSpent: existing.xpSpent, notesChanged: notes !== undefined },
      existing.student.centerId ?? user.centerId ?? "PLATFORM",
      request.headers.get("x-forwarded-for") ?? undefined,
    ] as const;
    if (status === "FULFILLED") await auditApprove(...auditArgs);
    else if (status === "REJECTED") await auditReject(...auditArgs);
    else await auditUpdate(...auditArgs);

    return NextResponse.json({ success: true, data: redemption });
  } catch (error) {
    if (error instanceof AlreadyProcessedError) {
      return NextResponse.json({ success: false, error: "Redemption was already processed" }, { status: 409 });
    }
    console.error("Error updating redemption:", error);
    return NextResponse.json({ success: false, error: "Failed to update redemption" }, { status: 500 });
  }
}

class AlreadyProcessedError extends Error {}
