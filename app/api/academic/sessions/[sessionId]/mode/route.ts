// @featuretrace:booking-conflicts — Changing a session's mode or room: a room already booked at that time is refused (WF-10b).
// Layer: router
// Data flow: PATCH /api/academic/sessions/[sessionId]/mode → findConflicts (room only, not itself) → 409 or Session update
//            (centre-scoped)
// Related: lib/tutoring/booking-conflicts.ts
// Tests: tests/api/booking-conflicts-schedule.test.ts
import { clientIp } from "@/lib/request-ip";
/**
 * Session Mode API - Update session mode (ONLINE/PHYSICAL)
 *
 * PATCH /api/sessions/[sessionId]/mode - Update session mode
 *
 * This endpoint allows teachers/supervisors to switch a session between
 * ONLINE and PHYSICAL modes and set the appropriate meeting link or location.
 */

import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { validateCentreAccess } from "@/lib/tenancy";
import { auditUpdate } from "@/lib/audit";
import { Role } from "@prisma/client";
import { centreTimezone, isHttpUrl } from "@/lib/academic/route-helpers";
import { conflictRefusal, findConflicts } from "@/lib/tutoring/booking-conflicts";
import { sessionEnd } from "@/lib/tutoring/my-day";

/**
 * PATCH /api/sessions/[sessionId]/mode
 * Update session mode and related fields
 *
 * Body:
 * - sessionMode: "ONLINE" | "PHYSICAL" (required)
 * - meetingLink: string (optional, for ONLINE mode)
 * - physicalLocation: string (optional, for PHYSICAL mode)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check permissions - Only Teacher, Supervisor, and Admins can update session mode
    if (!hasPermission(session, Permissions.SESSION_CREATE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { sessionId } = await params;
    const body = await request.json();

    // Validate required fields
    if (!body.sessionMode || !["ONLINE", "PHYSICAL"].includes(body.sessionMode)) {
      return NextResponse.json(
        { error: "Invalid sessionMode. Must be ONLINE or PHYSICAL" },
        { status: 400 }
      );
    }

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

    // Validate centre access using session.centreId directly and fail closed if missing
    const sessionCentreId = existingSession.centreId;
    if (!sessionCentreId) {
      return NextResponse.json(
        { error: "Session centre is not configured" },
        { status: 403 }
      );
    }
    validateCentreAccess(session, sessionCentreId);

    // Teachers may only change sessions they teach
    if (session.user.role === "TEACHER" && existingSession.tutorId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Prepare update data based on mode
    const updateData: Prisma.SessionUpdateInput = {
      sessionMode: body.sessionMode,
    };

    if (body.sessionMode === "ONLINE") {
      // For ONLINE mode, set meeting link and clear physical location
      updateData.meetingLink = body.meetingLink || existingSession.meetingLink;
      updateData.physicalLocation = null;

      // Basic URL validation for meeting link if provided
      // AUD-security-9 (B-L8): http(s) only; `new URL()` alone accepts javascript:.
      if (body.meetingLink && !isHttpUrl(body.meetingLink)) {
        return NextResponse.json({ error: "Invalid meeting link URL" }, { status: 400 });
      }
    } else if (body.sessionMode === "PHYSICAL") {
      // For PHYSICAL mode, set location and clear meeting link
      updateData.physicalLocation = body.physicalLocation || existingSession.physicalLocation;
      updateData.meetingLink = null;
    }

    // WF-10b: a room is never double-booked. Only the room changes here, so only the room is checked (not against itself).
    const room = body.sessionMode === "PHYSICAL" ? (updateData.physicalLocation as string | null | undefined) : null;
    if (room?.trim() && existingSession.status !== "CANCELLED") {
      const conflicts = await findConflicts(prisma, sessionCentreId, {
        start: existingSession.startTime,
        end: sessionEnd(existingSession),
        room,
        excludeSessionId: existingSession.id,
      });
      const refusal = conflictRefusal(conflicts, await centreTimezone(sessionCentreId), false);
      if (refusal) return NextResponse.json(refusal, { status: 409 });
    }

    // Capture before state for audit
    const beforeState = {
      sessionMode: existingSession.sessionMode,
      meetingLink: existingSession.meetingLink,
      physicalLocation: existingSession.physicalLocation,
    };

    // Update session
    const updatedSession = await prisma.session.update({
      where: { id: sessionId },
      data: updateData,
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

    // Audit log
    await auditUpdate(
      session.user.id,
      session.user.name || session.user.email || 'Unknown',
      session.user.role as Role,
      "Session",
      updatedSession.id,
      beforeState,
      {
        sessionMode: updatedSession.sessionMode,
        meetingLink: updatedSession.meetingLink,
        physicalLocation: updatedSession.physicalLocation,
      },
      sessionCentreId,
      clientIp(request)
    );

    return NextResponse.json({ session: updatedSession });
  } catch (error: unknown) {
    console.error("Error updating session mode:", error);
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json(
        { error: error.message },
        { status: error.message === "UNAUTHORIZED" ? 401 : 403 }
      );
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
