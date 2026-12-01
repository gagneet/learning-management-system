// @featuretrace:gamification — Staff award a catalogue badge (BadgeDefinition) to a student; idempotent, audited.
// Layer: router
// Related: lib/gamification-utils.ts, app/dashboard/student/gamification/page.tsx
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditCreate } from "@/lib/audit";
import { gamificationFor } from "@/lib/gamification-settings";

const STAFF = ["TEACHER", "CENTER_SUPERVISOR", "CENTER_ADMIN", "SUPER_ADMIN"];

// POST /api/gamification/award-badge  { userId, badgeId }
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (!STAFF.includes(user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: { userId?: unknown; badgeId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const { userId, badgeId } = body;
  if (typeof userId !== "string" || !userId || typeof badgeId !== "string" || !badgeId) {
    return NextResponse.json({ error: "userId and badgeId are required" }, { status: 400 });
  }

  try {
    const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, centerId: true, role: true } });
    if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });
    if (user.role !== "SUPER_ADMIN" && target.centerId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (target.role !== "STUDENT") {
      return NextResponse.json({ error: "Badges can only be awarded to students" }, { status: 400 });
    }
    if (!(await gamificationFor(target.centerId)).enabled) {
      return NextResponse.json({ error: "Rewards are switched off for this centre" }, { status: 403 });
    }

    const definition = await prisma.badgeDefinition.findUnique({ where: { id: badgeId } });
    if (!definition?.isActive) return NextResponse.json({ error: "Badge not found" }, { status: 404 });

    const { count } = await prisma.badgeAward.createMany({ data: [{ userId, badgeId }], skipDuplicates: true });
    const award = await prisma.badgeAward.findUnique({ where: { userId_badgeId: { userId, badgeId } } });
    if (count === 0) return NextResponse.json(award, { status: 200 });

    await auditCreate(
      user.id,
      user.name || user.email || "Unknown",
      user.role as Role,
      "BadgeAward",
      award?.id ?? `${userId}:${badgeId}`,
      { userId, badgeId, name: definition.name },
      target.centerId,
      request.headers.get("x-forwarded-for") || undefined
    );
    return NextResponse.json(award, { status: 201 });
  } catch (error) {
    console.error("Error awarding badge:", error);
    return NextResponse.json({ error: "Failed to award badge" }, { status: 500 });
  }
}
