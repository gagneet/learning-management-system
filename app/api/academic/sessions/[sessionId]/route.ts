// @featuretrace:tutor-student-scope — A session's roster: a tutor reads another tutor's session only while the centre switch is off (AUD-logic-3).
// Layer: router
// Data flow: GET /api/academic/sessions/[sessionId] → tutorsOwnOnlyFor → Session + enrolments (centre-scoped)
// Tests: tests/api/tutor-student-scope.test.ts
// @featuretrace:booking-conflicts — Moving a session (PUT with a new start or end): a tutor or room overlap blocks (409); a
//                                   student overlap needs allowOverlap. Status-only changes are not checked.
// @featuretrace:session-ended-edits — AUD-security-5 (B-M4): a tutor can't change times or title once the session has ended; leaders can (audited).
// @featuretrace:status-compare-and-set — AUD-security-4 (B-M1): the write is conditional on the status validated above; 409 if it changed meanwhile.
// Layer: router
// Data flow: PUT /api/academic/sessions/[sessionId] → findConflicts (the session's tutor, room and students) → Session (centre-scoped)
// Related: lib/tutoring/booking-conflicts.ts
//          lib/notifications-db.ts (NOT-10: leaving Scheduled settles SESSION_UNRESOLVED)
//          lib/tutoring/session-end.ts (AUD-security-5: endedSessionEditBlock)
// Tests: tests/api/booking-conflicts.test.ts, tests/api/session-end.test.ts, tests/api/notifications-settle.test.ts, tests/api/session-ended-edits.test.ts,
//        tests/api/status-compare-and-set.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditCreate, auditUpdate } from "@/lib/audit";
import { ensureCatchUpsForSessions } from "@/lib/catchups";
import { endOpenEnrolments, endedSessionEditBlock } from "@/lib/tutoring/session-end";
import { settleNotifications } from "@/lib/notifications-db";
import { Prisma, Role, SessionStatus } from "@prisma/client";
import { centreTimezone, isHttpUrl, isOneOf, parseDate } from "@/lib/academic/route-helpers";
import { acceptedWarnings, conflictRefusal, findConflicts } from "@/lib/tutoring/booking-conflicts";
import { sessionEnd } from "@/lib/tutoring/my-day";
import { tutorsOwnOnlyFor } from "@/lib/tutor-student-access";

// Completed and cancelled sessions are terminal.
const SESSION_TRANSITIONS: Record<SessionStatus, SessionStatus[]> = {
  SCHEDULED: ["LIVE", "COMPLETED", "CANCELLED"],
  LIVE: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

// GET /api/sessions/[sessionId] - Get session details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { sessionId } = await params;

  try {
    const liveSession = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        class: {
          select: {
            id: true,
            name: true,
            centreId: true,
          },
        },
        studentEnrollments: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            course: {
              select: {
                id: true,
                title: true,
                centerId: true,
              },
            },
            lesson: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
        attendanceRecords: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!liveSession) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    // Check permissions using the session's own centreId as the authoritative tenant
    const sessionCentreId = liveSession.centreId;
    if (user.role !== "SUPER_ADMIN") {
      if (!sessionCentreId || sessionCentreId !== user.centerId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    // Participant-level access for roles that can't view every session. `own` = the students whose rows this caller may see.
    const enrolledIds = liveSession.studentEnrollments.map((e) => e.studentId);
    let own: Set<string> | null = null;
    if (user.role === "STUDENT") {
      if (!enrolledIds.includes(user.id)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      own = new Set([user.id]);
    }
    if (user.role === "PARENT") {
      const children = await prisma.user.findMany({
        where: { parentId: user.id, id: { in: enrolledIds } },
        select: { id: true },
      });
      if (children.length === 0) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      own = new Set(children.map((c) => c.id));
    }
    if (user.role === "FINANCE_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    // AUD-logic-3: while the centre keeps tutors to their own students, another tutor's session (its roster, notes
    // and register) is as if it didn't exist.
    if (user.role === "TEACHER" && liveSession.tutorId !== user.id && (await tutorsOwnOnlyFor(sessionCentreId))) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    // Students and parents see only their own (their child's) enrolment and register row, never classmates' tutor notes,
    // assessment data, attendance or end times (review on #102, CWE-200), and no email addresses.
    if (own) {
      const mine = own;
      return NextResponse.json({
        ...liveSession,
        studentEnrollments: liveSession.studentEnrollments
          .filter((e) => mine.has(e.studentId))
          .map((e) => ({ ...e, student: { ...e.student, email: null } })),
        attendanceRecords: liveSession.attendanceRecords
          .filter((a) => mine.has(a.studentId))
          .map((a) => ({ ...a, student: { ...a.student, email: null } })),
      });
    }

    return NextResponse.json(liveSession);
  } catch (error) {
    console.error("Error fetching session:", error);
    return NextResponse.json(
      { error: "Failed to fetch session" },
      { status: 500 }
    );
  }
}

// PUT /api/sessions/[sessionId] - Update session details
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { sessionId } = await params;

  // Only teachers and admins can update sessions
  if (!["TEACHER", "CENTER_SUPERVISOR", "CENTER_ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      title,
      description,
      startTime,
      endTime,
      status,
      recordingUrl,
      allowOverlap,
    } = body;

    // Get existing session
    const existingSession = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        class: {
          select: {
            centreId: true,
          },
        },
        studentEnrollments: {
          include: {
            course: {
              select: {
                centerId: true,
              },
            },
          },
        },
      },
    });

    if (!existingSession) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    // Check permissions using the session's own centreId as the authoritative tenant
    const sessionCentreId = existingSession.centreId;
    if (user.role !== "SUPER_ADMIN") {
      if (!sessionCentreId || sessionCentreId !== user.centerId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    // Teachers may only edit sessions they teach
    if (user.role === "TEACHER" && existingSession.tutorId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (status !== undefined && status !== existingSession.status) {
      if (!isOneOf(SessionStatus, status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      if (!SESSION_TRANSITIONS[existingSession.status].includes(status)) {
        return NextResponse.json(
          { error: `Cannot change status from ${existingSession.status} to ${status}` },
          { status: 400 }
        );
      }
    }

    const parsedStart = startTime ? parseDate(startTime) : undefined;
    const parsedEnd = endTime ? parseDate(endTime) : undefined;
    if (parsedStart === null || parsedEnd === null) {
      return NextResponse.json({ error: "Invalid startTime or endTime" }, { status: 400 });
    }

    // AUD-security-9 (B-L8): a recording link is http(s) only (null or "" clears it).
    if (recordingUrl != null && recordingUrl !== "" && !isHttpUrl(recordingUrl)) {
      return NextResponse.json({ error: "recordingUrl must be an http(s) link" }, { status: 400 });
    }

    // AUD-security-5 (B-M4): a tutor can't move or rename a session once it has ended; a leader can (audited below).
    const editBlock = endedSessionEditBlock(user.role, existingSession, { title, startTime: parsedStart, endTime: parsedEnd });
    if (editBlock) return NextResponse.json({ error: editBlock }, { status: 409 });

    // WF-10: a new start or end is a move; check the session's tutor, room and students at the new time.
    let overlapAccepted: string[] = [];
    if ((parsedStart || parsedEnd) && status !== "CANCELLED" && existingSession.status !== "CANCELLED") {
      const start = parsedStart ?? existingSession.startTime;
      const end = sessionEnd({ startTime: start, endTime: parsedEnd ?? existingSession.endTime, duration: existingSession.duration });
      if (end <= start) {
        return NextResponse.json({ error: "endTime must be after startTime" }, { status: 400 });
      }
      const conflicts = await findConflicts(prisma, existingSession.centreId, {
        start,
        end,
        tutorId: existingSession.tutorId,
        room: existingSession.sessionMode === "ONLINE" ? null : existingSession.physicalLocation,
        studentIds: existingSession.studentEnrollments.map((e) => e.studentId),
        excludeSessionId: existingSession.id,
      });
      const timeZone = await centreTimezone(existingSession.centreId);
      const refusal = conflictRefusal(conflicts, timeZone, allowOverlap === true);
      if (refusal) return NextResponse.json(refusal, { status: 409 });
      overlapAccepted = acceptedWarnings(conflicts, timeZone);
    }

    // Update session. WF-3a: "End session for all" ends every student still working in the same transaction; a student
    // ended earlier keeps their own time.
    const endingForAll = status === "COMPLETED" && existingSession.status !== "COMPLETED";
    // AUD-security-4 (B-M1): compare-and-set on the status checked above, so a racing Start, End, Cancel or the expiry job
    // can't overwrite a state it never saw (P2025 below → 409, the transaction rolls back).
    const updatedSession = await prisma.$transaction(async (tx) => {
      const updated = await tx.session.update({
        where: { id: sessionId, status: existingSession.status },
        data: {
          title,
          description,
          startTime: parsedStart,
          endTime: parsedEnd,
          status,
          recordingUrl: recordingUrl === "" ? null : recordingUrl,
        },
        include: {
          class: true,
          studentEnrollments: {
            include: {
              student: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
              course: true,
              lesson: true,
            },
          },
          attendanceRecords: {
            include: {
              student: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      });
      if (endingForAll) await endOpenEnrolments(tx, [sessionId], new Date(), user.id);
      // NOT-10: started, or resolved as ran / did not run, so the "Session not started" reminders are done with.
      if (status !== undefined && existingSession.status === "SCHEDULED" && status !== "SCHEDULED") {
        await settleNotifications("SESSION_UNRESOLVED", "sessionId", [sessionId], tx);
      }
      return updated;
    });

    await auditUpdate(
      user.id,
      user.name || "Unknown",
      user.role as Role,
      "Session",
      updatedSession.id,
      {
        title: existingSession.title,
        startTime: existingSession.startTime,
        endTime: existingSession.endTime,
        status: existingSession.status,
      },
      {
        title: updatedSession.title,
        startTime: updatedSession.startTime,
        endTime: updatedSession.endTime,
        status: updatedSession.status,
        ...(overlapAccepted.length > 0 && { overlapAccepted }),
      },
      // OPS-12: the session's own centre (a super admin may act on another centre's session from Today in the centre).
      existingSession.centreId ?? user.centerId,
      clientIp(request)
    );

    // WF-6: absences marked while the session ran get their catch-ups now that it has ended.
    if (endingForAll) {
      for (const pkg of await ensureCatchUpsForSessions([sessionId])) {
        await auditCreate(
          user.id,
          user.name || "Unknown",
          user.role as Role,
          "CatchUpPackage",
          pkg.id,
          { studentId: pkg.studentId, sessionId, status: pkg.status, dueDate: pkg.dueDate },
          existingSession.centreId,
          clientIp(request)
        );
      }
    }

    return NextResponse.json(overlapAccepted.length > 0 ? { ...updatedSession, warnings: overlapAccepted } : updatedSession);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "This session changed meanwhile. Reload and try again." }, { status: 409 });
    }
    console.error("Error updating session:", error);
    return NextResponse.json(
      { error: "Failed to update session" },
      { status: 500 }
    );
  }
}
