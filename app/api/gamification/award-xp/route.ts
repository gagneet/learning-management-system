// @featuretrace:gamification — Staff manual XP award (TUTOR_RECOGNITION), audited.
// Layer: router
// Related: lib/gamification-utils.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { Role, XPSource } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { awardXP } from "@/lib/gamification-utils";
import { auditCreate } from "@/lib/audit";
import { gamificationFor } from "@/lib/gamification-settings";
import { XP_AWARDS } from "@/lib/config/gamification";

// Recognition never pays more than one lesson mastered (research rule 4).
const MAX_MANUAL_XP = XP_AWARDS.TUTOR_STAR;

// POST /api/gamification/award-xp - Staff award XP to a student
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  if (!["TEACHER", "CENTER_SUPERVISOR", "CENTER_ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { userId?: unknown; xp?: unknown; reason?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { userId, xp, reason } = body;
  if (typeof userId !== "string" || !userId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }
  if (typeof xp !== "number" || !Number.isInteger(xp) || xp <= 0 || xp > MAX_MANUAL_XP) {
    return NextResponse.json({ error: `xp must be an integer between 1 and ${MAX_MANUAL_XP}` }, { status: 400 });
  }
  // Manual awards are always recognition; the client never chooses the source.
  const source = XPSource.TUTOR_RECOGNITION;
  if (userId === user.id) {
    return NextResponse.json({ error: "You cannot award XP to yourself" }, { status: 403 });
  }

  try {
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, centerId: true, role: true },
    });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (user.role !== "SUPER_ADMIN" && target.centerId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (target.role !== "STUDENT") {
      return NextResponse.json({ error: "XP can only be awarded to students" }, { status: 400 });
    }
    if (!(await gamificationFor(target.centerId)).enabled) {
      return NextResponse.json({ error: "Rewards are switched off for this centre" }, { status: 403 });
    }

    const description = typeof reason === "string" && reason.trim() ? reason.trim().slice(0, 500) : "Awarded by staff";
    const before = await prisma.gamificationProfile.findUnique({ where: { userId }, select: { level: true } });
    // No sourceId: manual recognition is never deduplicated, so awardXP always returns a profile.
    const profile = await awardXP(userId, xp, description, source);
    if (!profile) return NextResponse.json({ error: "Not awarded" }, { status: 409 });

    await auditCreate(
      user.id,
      user.name || user.email || "Unknown",
      user.role as Role,
      "XPTransaction",
      userId,
      { userId, xp, source, reason: description },
      target.centerId,
      clientIp(request)
    );

    return NextResponse.json({
      profile,
      awarded: { xp, reason: description, levelUp: profile.level > (before?.level ?? 1) },
    });
  } catch (error) {
    console.error("Error awarding XP:", error);
    return NextResponse.json({ error: "Failed to award XP" }, { status: 500 });
  }
}
