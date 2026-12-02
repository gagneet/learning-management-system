import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { auditCreate } from "@/lib/audit";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { RecurrenceType } from "@prisma/client";
import {
  centreTimezone,
  isOneOf,
  isValidTimeZone,
  parseDate,
  zonedParts,
  zonedTimeToUtc,
} from "@/lib/academic/route-helpers";

/**
 * GET /api/academic/classes/[id]/schedule - List schedule rules for a class
 * POST /api/academic/classes/[id]/schedule - Add a new schedule rule
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const { id } = await params;

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  try {
    // Verify class exists and check center access
    const classCohort = await prisma.classCohort.findUnique({
      where: { id },
      select: { centreId: true }
    });

    if (!classCohort) {
      return NextResponse.json({ error: "Class not found" }, { status: 404 });
    }

    if (user.role !== "SUPER_ADMIN" && classCohort.centreId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const rules = await prisma.classScheduleRule.findMany({
      where: {
        classId: id,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ success: true, data: rules });
  } catch (error) {
    console.error("Error fetching schedule rules:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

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

  if (!["CENTER_ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Class must exist and belong to the caller's centre
    const classCohort = await prisma.classCohort.findUnique({
      where: { id },
      select: { centreId: true },
    });

    if (!classCohort) {
      return NextResponse.json({ error: "Class not found" }, { status: 404 });
    }

    if (user.role !== "SUPER_ADMIN" && classCohort.centreId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const {
      recurrence = "WEEKLY",
      startDate,
      endDate,
      daysOfWeek = [],
      startTime,
      durationMin = 60,
      timezone = await centreTimezone(classCohort.centreId),
    } = body;

    // Validate required fields
    if (!startDate || !startTime) {
      return NextResponse.json(
        { error: "startDate and startTime are required" },
        { status: 400 }
      );
    }

    // Validate startTime format (HH:MM, 00:00-23:59)
    if (typeof startTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
      return NextResponse.json(
        { error: "startTime must be in HH:MM format" },
        { status: 400 }
      );
    }

    const parsedStart = parseDate(startDate);
    const parsedEnd = endDate ? parseDate(endDate) : null;
    if (!parsedStart || (endDate && !parsedEnd)) {
      return NextResponse.json({ error: "Invalid startDate or endDate" }, { status: 400 });
    }

    if (!isOneOf(RecurrenceType, recurrence)) {
      return NextResponse.json({ error: "Invalid recurrence" }, { status: 400 });
    }

    if (
      !Array.isArray(daysOfWeek) ||
      !daysOfWeek.every((d: unknown) => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6)
    ) {
      return NextResponse.json({ error: "daysOfWeek must be integers 0-6" }, { status: 400 });
    }

    if (!Number.isInteger(durationMin) || durationMin < 1 || durationMin > 24 * 60) {
      return NextResponse.json({ error: "durationMin must be a positive integer" }, { status: 400 });
    }

    if (!isValidTimeZone(timezone)) {
      return NextResponse.json({ error: "Invalid timezone" }, { status: 400 });
    }

    const newRule = await prisma.classScheduleRule.create({
      data: {
        classId: id,
        centreId: classCohort.centreId,
        recurrence,
        startDate: parsedStart,
        endDate: parsedEnd,
        daysOfWeek,
        startTime,
        durationMin,
        timezone,
      },
    });

    // Trigger session generation (Async/Background or inline for now)
    // For now, let's do it inline to show it works
    await generateSessionsFromRule(newRule.id);

    await auditCreate(user.id, user.name ?? "", user.role as Role, "ClassScheduleRule", newRule.id,
      { classId: id, recurrence: newRule.recurrence }, classCohort.centreId, clientIp(request));
    return NextResponse.json({ success: true, data: newRule }, { status: 201 });
  } catch (error) {
    console.error("Error creating schedule rule:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

async function generateSessionsFromRule(ruleId: string) {
  const rule = await prisma.classScheduleRule.findUnique({
    where: { id: ruleId },
    include: { class: true },
  });

  if (!rule || rule.recurrence !== "WEEKLY" || !rule.daysOfWeek.length) return;

  const sessions = [];
  const tz = rule.timezone;
  const [hours, minutes] = rule.startTime.split(":").map(Number);
  // Walk calendar days in the rule's timezone, not the server's.
  const first = zonedParts(rule.startDate, tz);
  // Generate sessions for the next 12 weeks or until endDate
  const endLimit = rule.endDate
    ? new Date(rule.endDate)
    : new Date(rule.startDate.getTime() + 12 * 7 * 24 * 60 * 60 * 1000);

  // Safety check to prevent infinite loop or excessive iterations
  const maxIterations = 365;

  for (let i = 0; i < maxIterations; i++) {
    const dayStart = zonedTimeToUtc(first.year, first.month, first.day + i, 0, 0, tz);
    if (dayStart > endLimit) break;

    const weekday = new Date(Date.UTC(first.year, first.month, first.day + i)).getUTCDay();
    if (rule.daysOfWeek.includes(weekday)) {
      const sessionStart = zonedTimeToUtc(first.year, first.month, first.day + i, hours, minutes, tz);
      const sessionEnd = new Date(sessionStart.getTime() + rule.durationMin * 60 * 1000);

      sessions.push({
        centreId: rule.centreId,
        classId: rule.classId,
        tutorId: rule.class.teacherId,
        title: `${rule.class.name} - Session`,
        startTime: sessionStart,
        endTime: sessionEnd,
        status: "SCHEDULED",
        sessionMode: "PHYSICAL", // Default
        provider: "OTHER",
        timezone: tz,
      });
    }
  }

  // Bulk create sessions (skipDuplicates to avoid overlaps if schema supported it,
  // but here we manually filter against existing sessions)
  if (sessions.length > 0) {
    // Basic uniqueness guard: check existing sessions for this class and startTimes
    const startTimes = sessions.map(s => s.startTime);
    const existing = await prisma.session.findMany({
      where: {
        classId: rule.classId,
        startTime: { in: startTimes }
      },
      select: { startTime: true }
    });

    const existingTimes = new Set(existing.map(e => e.startTime.getTime()));
    const newSessions = sessions.filter(s => !existingTimes.has(s.startTime.getTime()));

    if (newSessions.length > 0) {
      await prisma.session.createMany({
        data: newSessions as any,
      });
    }
  }
}
