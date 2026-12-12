// @featuretrace:booking-conflicts — A class schedule rule creates its sessions only when no occurrence double-books the class's
//                                   tutor; a student clash needs allowOverlap (WF-10b, SCH-4).
// Layer: router
// Data flow: ScheduleRuleForm → POST /api/academic/classes/[id]/schedule → weeklyOccurrences → bookingsFor (one query over
//            the span) + conflictsWithAny → 409, or ClassScheduleRule + Session rows in one transaction (centre-scoped)
// Related: lib/tutoring/booking-conflicts.ts
//          app/admin/classes/[id]/schedule/ScheduleRuleForm.tsx
// Tests: tests/api/booking-conflicts-schedule.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { auditCreate } from "@/lib/audit";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { RecurrenceType, type Prisma } from "@prisma/client";
import { acceptedWarnings, bookingsFor, conflictRefusal, conflictsWithAny } from "@/lib/tutoring/booking-conflicts";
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

  // Staff only, like GET /api/academic/classes (AUD-simplify-6 review)
  if (user.role === "STUDENT" || user.role === "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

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

  if (!hasPermission(session, Permissions.CLASS_UPDATE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Class must exist and belong to the caller's centre
    const classCohort = await prisma.classCohort.findUnique({
      where: { id },
      select: { centreId: true, teacherId: true, name: true },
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

    if (recurrence === "WEEKLY" && daysOfWeek.length === 0) {
      return NextResponse.json({ error: "Pick at least one day of the week" }, { status: 400 });
    }

    if (!Number.isInteger(durationMin) || durationMin < 1 || durationMin > 24 * 60) {
      return NextResponse.json({ error: "durationMin must be a positive integer" }, { status: 400 });
    }

    if (!isValidTimeZone(timezone)) {
      return NextResponse.json({ error: "Invalid timezone" }, { status: 400 });
    }

    const tutorId = classCohort.teacherId;
    const centreId = classCohort.centreId;
    const slots = recurrence === "WEEKLY" ? weeklyOccurrences(parsedStart, parsedEnd, daysOfWeek, startTime, durationMin, timezone) : [];

    // One transaction: check every occurrence (WF-10b), then write the rule and its sessions — all or nothing.
    const result = await prisma.$transaction(async (tx) => {
      // Occurrences the class already has at the same start are skipped (as before), so they never clash with themselves.
      const existing = slots.length
        ? await tx.session.findMany({ where: { classId: id, startTime: { in: slots.map((s) => s.start) } }, select: { startTime: true } })
        : [];
      const taken = new Set(existing.map((e) => e.startTime.getTime()));
      const fresh = slots.filter((s) => !taken.has(s.start.getTime()));

      const members = await tx.classMembership.findMany({ where: { classId: id, status: "ACTIVE" }, select: { studentId: true } });
      const studentIds = members.map((m) => m.studentId);
      // ponytail: generated sessions have no room, so only the tutor and the class's students are checked.
      const bookings = fresh.length
        ? await bookingsFor(tx, centreId, { start: fresh[0].start, end: fresh[fresh.length - 1].end, tutorId, studentIds })
        : [];
      const conflicts = conflictsWithAny(fresh.map((s) => ({ ...s, tutorId, studentIds })), bookings);
      const refusal = conflictRefusal(conflicts, timezone, body.allowOverlap === true);
      if (refusal) return { refusal };

      const rule = await tx.classScheduleRule.create({
        data: {
          classId: id,
          centreId,
          recurrence,
          startDate: parsedStart,
          endDate: parsedEnd,
          daysOfWeek,
          startTime,
          durationMin,
          timezone,
        },
      });
      if (fresh.length) {
        await tx.session.createMany({
          data: fresh.map((s): Prisma.SessionCreateManyInput => ({
            centreId,
            classId: id,
            tutorId,
            title: `${classCohort.name} - Session`,
            startTime: s.start,
            endTime: s.end,
            status: "SCHEDULED",
            sessionMode: "PHYSICAL",
            provider: "OTHER",
            timezone,
          })),
        });
      }
      return { rule, overlapAccepted: acceptedWarnings(conflicts, timezone) };
    });
    if ("refusal" in result) return NextResponse.json(result.refusal, { status: 409 });
    const { rule: newRule, overlapAccepted } = result;

    await auditCreate(user.id, user.name ?? "", user.role as Role, "ClassScheduleRule", newRule.id,
      { classId: id, recurrence: newRule.recurrence, ...(overlapAccepted.length > 0 && { overlapAccepted }) },
      centreId, clientIp(request));
    return NextResponse.json({ success: true, data: newRule, warnings: overlapAccepted }, { status: 201 });
  } catch (error) {
    console.error("Error creating schedule rule:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

/** Every occurrence of a weekly rule: calendar days walked in the rule's timezone (not the server's), 12 weeks or to endDate. */
function weeklyOccurrences(
  startDate: Date,
  endDate: Date | null,
  daysOfWeek: number[],
  startTime: string,
  durationMin: number,
  tz: string,
): { start: Date; end: Date }[] {
  const out: { start: Date; end: Date }[] = [];
  const [hours, minutes] = startTime.split(":").map(Number);
  const first = zonedParts(startDate, tz);
  const endLimit = endDate ?? new Date(startDate.getTime() + 12 * 7 * 24 * 60 * 60 * 1000);
  // At most a year of days, so a far-off endDate cannot loop for ever.
  for (let i = 0; i < 365; i++) {
    const dayStart = zonedTimeToUtc(first.year, first.month, first.day + i, 0, 0, tz);
    if (dayStart > endLimit) break;
    const weekday = new Date(Date.UTC(first.year, first.month, first.day + i)).getUTCDay();
    if (!daysOfWeek.includes(weekday)) continue;
    const start = zonedTimeToUtc(first.year, first.month, first.day + i, hours, minutes, tz);
    out.push({ start, end: new Date(start.getTime() + durationMin * 60 * 1000) });
  }
  return out;
}
