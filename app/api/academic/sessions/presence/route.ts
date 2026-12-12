// @featuretrace:tutoring-presence — Records presence events; only HEARTBEATs under 120 s apart add active time.
// Layer: router
// Data flow: PresenceReporter → POST /api/academic/sessions/presence → SessionPresenceLog + StudentSessionEnrollment.activeMs (centre-scoped)
// Related: lib/tutoring/presence.ts
//          components/tutoring/PresenceReporter.tsx
// Table: SessionPresenceLog, StudentSessionEnrollment
// Tests: tests/api/presence.test.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ENDED_FOR_STUDENT, studentCanWork } from "@/lib/tutoring/session-end";

/**
 * POST /api/academic/sessions/presence
 *
 * Records student presence events (JOIN, LEAVE, HEARTBEAT)
 * and updates accumulated active time.
 */
const PRESENCE_EVENTS = ["JOIN", "LEAVE", "HEARTBEAT", "DISCONNECT", "RECONNECT"];

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  try {
    const body = await request.json();
    const { sessionId, enrollmentId, event } = body;

    if (!sessionId || !enrollmentId || !event) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!PRESENCE_EVENTS.includes(event)) {
      return NextResponse.json({ error: "Invalid event" }, { status: 400 });
    }

    const now = new Date();

    // Fetch current enrollment state
    const enrollment = await prisma.studentSessionEnrollment.findUnique({
      where: { id: enrollmentId },
      select: {
        id: true,
        studentId: true,
        sessionId: true,
        centreId: true,
        lastActiveAt: true,
        activeMs: true,
        endedAt: true,
        session: { select: { status: true } },
      }
    });

    if (!enrollment) {
      return NextResponse.json({ error: "Enrollment not found" }, { status: 404 });
    }

    // Security: Verify enrollment belongs to the claimed sessionId
    if (enrollment.sessionId !== sessionId) {
      return NextResponse.json({ error: "Invalid session context" }, { status: 400 });
    }

    // Only the enrolled student reports their own presence
    if (enrollment.studentId !== user.id || enrollment.centreId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // AUD-security-9 (B-L5): presence counts only while the student can still work (session LIVE, their part not ended).
    if (!studentCanWork(enrollment.session, enrollment.endedAt)) {
      return NextResponse.json({ error: ENDED_FOR_STUDENT }, { status: 409 });
    }

    const lastActive = enrollment.lastActiveAt ? new Date(enrollment.lastActiveAt) : null;

    // Logic for updating active time based on heartbeats
    let incrementMs = 0;
    if (event === "HEARTBEAT" && lastActive) {
      const diffMs = now.getTime() - lastActive.getTime();

      // If the gap is reasonable (e.g. < 2 minutes), accumulate it
      // This handles network jitters while preventing massive jumps from stale sessions
      if (diffMs > 0 && diffMs < 120000) {
        incrementMs = diffMs;
      }
    }

    // Record the event in the presence log
    await prisma.sessionPresenceLog.create({
      data: {
        sessionId,
        studentId: enrollment.studentId,
        enrollmentId,
        event,
        timestamp: now,
        centreId: enrollment.centreId,
      }
    });

    // Update enrollment state
    // Conditional on lastActiveAt so concurrent heartbeats (multiple tabs) can't double-count
    const result = await prisma.studentSessionEnrollment.updateMany({
      where: { id: enrollmentId, lastActiveAt: enrollment.lastActiveAt },
      data: {
        lastActiveAt: now,
        activeMs: { increment: incrementMs },
        // Update joinedAt if first join
        joinedAt: event === "JOIN" && !enrollment.lastActiveAt ? now : undefined,
        leftAt: event === "LEAVE" || event === "DISCONNECT" ? now : undefined,
      }
    });

    return NextResponse.json({
      success: true,
      activeMs: enrollment.activeMs + (result.count > 0 ? incrementMs : 0),
      timestamp: now,
    });

  } catch (error) {
    console.error("Error recording presence:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
