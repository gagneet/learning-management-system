import { NextRequest, NextResponse } from "next/server";
import { Role, XPSource } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { awardXP } from "@/lib/gamification-utils";
import { auditCreate } from "@/lib/audit";
import { isOneOf } from "@/lib/academic/route-helpers";

const MAX_MANUAL_XP = 1000;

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

  let body: { userId?: unknown; xp?: unknown; reason?: unknown; source?: unknown };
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
  const source = body.source === undefined ? XPSource.LESSON_COMPLETION : body.source;
  if (!isOneOf(XPSource, source)) {
    return NextResponse.json({ error: "Invalid source" }, { status: 400 });
  }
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

    const description = typeof reason === "string" && reason.trim() ? reason.trim().slice(0, 500) : "Awarded by staff";
    const before = await prisma.gamificationProfile.findUnique({ where: { userId }, select: { level: true } });
    const profile = await awardXP(userId, xp, description, source);

    await auditCreate(
      user.id,
      user.name || user.email || "Unknown",
      user.role as Role,
      "XPTransaction",
      userId,
      { userId, xp, source, reason: description },
      target.centerId,
      request.headers.get("x-forwarded-for") || undefined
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
