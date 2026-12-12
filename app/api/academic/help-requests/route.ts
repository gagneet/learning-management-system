// @featuretrace:tutoring-work-record — Students raise help requests in a live session; each one is added to the work record.
// @featuretrace:help-request — Creating a request notifies the session tutor with a link to its detail page.
// Layer: router
// Data flow: student help page → POST /api/academic/help-requests → raiseHelpRequest → HelpRequest + recordWork(HELP_REQUESTED) + notify (centre-scoped)
// Related: lib/tutoring/work-record.ts
//          lib/help-requests-db.ts (NOT-10: raiseHelpRequest, shared with the seed)
//          lib/help-requests.ts (HELP_ALREADY_OPEN: the 409 code a student page words by band, R2-9)
// Table: HelpRequest, ActivityLog
// Tests: tests/api/tutoring-work-record.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditCreate } from "@/lib/audit";
import type { Role } from "@prisma/client";
import { isUniqueViolation } from "@/lib/academic/route-helpers";
import { HelpRequestPriority, HelpRequestStatus, type Prisma } from "@prisma/client";
import { privacyFor } from "@/lib/centre-privacy";
import { raiseHelpRequest } from "@/lib/help-requests-db";
import { ENDED_FOR_STUDENT } from "@/lib/tutoring/session-end";
import { HELP_ALREADY_OPEN, HELP_STAFF_ROLES, MAX_HELP_REPLY } from "@/lib/help-requests";

// GET /api/v1/help-requests - List help requests
export async function GET(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { searchParams } = new URL(request.url);

  const studentId = searchParams.get("studentId");
  const sessionEnrollmentId = searchParams.get("sessionEnrollmentId");
  const sessionId = searchParams.get("sessionId");
  const status = searchParams.get("status");

  try {
    // Build where clause based on role and filters
    const where: Prisma.HelpRequestWhereInput = {};
    let childIds: string[] = [];

    // Authorization
    if (user.role === "STUDENT") {
      where.studentId = user.id;
    } else if (user.role === "PARENT") {
      // Whether parents see help requests is the centre's decision (Centre Settings › Privacy; default off).
      if (!(await privacyFor(user.centerId)).parentsSeeHelpRequests) {
        return NextResponse.json({ error: "Your centre does not share help requests with parents" }, { status: 403 });
      }
      const children = await prisma.user.findMany({
        // Same centre as the parent, so the centre whose setting allowed this governs every row.
        where: { parentId: user.id, centerId: user.centerId },
        select: { id: true },
      });
      childIds = children.map((child) => child.id);
      where.studentId = { in: childIds };
    } else if (!HELP_STAFF_ROLES.includes(user.role)) {
      // AUD-security-9 (B-L3): only the staff who answer help (not finance, not the assessor) read the queue.
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    } else if (user.role !== "SUPER_ADMIN") {
      // ⚡ Bolt Optimization: Use direct centreId filter instead of relation join
      // This eliminates an expensive join on the User table.
      where.centreId = user.centerId;

      // Validate studentId if provided
      if (studentId) {
        const student = await prisma.user.findUnique({
          where: { id: studentId },
          select: { centerId: true },
        });

        if (!student || student.centerId !== user.centerId) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      }
    }

    // Apply filters. Parents may only narrow within their own children.
    if (studentId && user.role === "PARENT") {
      where.studentId = { in: childIds.includes(studentId) ? [studentId] : [] };
    } else if (studentId && user.role !== "STUDENT") {
      where.studentId = studentId;
    }

    if (sessionEnrollmentId) {
      where.enrollmentId = sessionEnrollmentId;
    }

    if (sessionId) {
      where.sessionId = sessionId;
    }

    if (status) {
      if (!Object.values(HelpRequestStatus).includes(status as HelpRequestStatus)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      where.status = status as HelpRequestStatus;
    }

    const helpRequests = await prisma.helpRequest.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        enrollment: {
          select: {
            id: true,
            session: {
              select: {
                id: true,
                title: true,
                startTime: true,
                tutorId: true,
              },
            },
          },
        },
        resolvedBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: [
        { status: "asc" }, // PENDING first
        { createdAt: "asc" }, // Oldest first
      ],
    });

    return NextResponse.json({
      success: true,
      data: helpRequests,
    });
  } catch (error) {
    console.error("Error fetching help requests:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch help requests" },
      { status: 500 }
    );
  }
}

// POST /api/v1/help-requests - Create a new help request
export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  // Only students can create help requests (or admins for testing)
  if (!["STUDENT", "SUPER_ADMIN", "CENTER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { sessionEnrollmentId, helpText } = body;
    // AUD-security-9 (B-L4): the student's message is optional text, as long as a reply may be.
    if (helpText != null && (typeof helpText !== "string" || helpText.length > MAX_HELP_REPLY)) {
      return NextResponse.json({ success: false, error: `The message can be at most ${MAX_HELP_REPLY} characters` }, { status: 400 });
    }
    // D1: students just ask; priority is a staff-only field.
    const priority = user.role === "STUDENT" ? HelpRequestPriority.MEDIUM : (body.priority ?? HelpRequestPriority.MEDIUM);
    if (!Object.values(HelpRequestPriority).includes(priority)) {
      return NextResponse.json({ error: "Invalid priority" }, { status: 400 });
    }

    // Validation
    if (!sessionEnrollmentId) {
      return NextResponse.json(
        {
          success: false,
          error: "sessionEnrollmentId is required",
        },
        { status: 400 }
      );
    }

    // Verify session enrollment exists and belongs to student
    const enrollment = await prisma.studentSessionEnrollment.findUnique({
      where: { id: sessionEnrollmentId },
      select: {
        studentId: true,
        centreId: true,
        endedAt: true,
        session: {
          select: {
            id: true,
            title: true,
            status: true,
            tutorId: true,
          },
        },
        planItems: { where: { exerciseId: { not: null } }, select: { exerciseId: true } },
      },
    });

    if (!enrollment) {
      return NextResponse.json(
        { success: false, error: "Session enrollment not found" },
        { status: 404 }
      );
    }

    if (
      user.role === "STUDENT" &&
      enrollment.studentId !== user.id
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (user.role !== "SUPER_ADMIN" && enrollment.centreId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Verify session is active
    if (enrollment.session.status !== "LIVE") {
      return NextResponse.json(
        {
          success: false,
          error: "Can only request help during live sessions",
        },
        { status: 400 }
      );
    }

    // WF-3a: the tutor has ended the session for this student; nobody will answer now.
    if (enrollment.endedAt) {
      return NextResponse.json({ success: false, error: ENDED_FOR_STUDENT }, { status: 409 });
    }

    // Check if there's already a pending request for this student in this session
    const existingRequest = await prisma.helpRequest.findFirst({
      where: {
        studentId: user.role === "STUDENT" ? user.id : enrollment.studentId,
        sessionId: enrollment.session.id,
        status: {
          in: ["PENDING", "ACKNOWLEDGED", "IN_PROGRESS"],
        },
      },
    });

    if (existingRequest) {
      return NextResponse.json(
        { success: false, error: "You already have an active help request. Please wait for it to be resolved.", code: HELP_ALREADY_OPEN },
        { status: 409 }
      );
    }

    let helpRequest;
    try {
      // NOT-10: the request, its work-record event and the tutor's notice, as the seed raises them too.
      helpRequest = await raiseHelpRequest(prisma, {
        studentId: user.role === "STUDENT" ? user.id : enrollment.studentId,
        enrollmentId: sessionEnrollmentId,
        centreId: enrollment.centreId,
        message: helpText,
        // Exercise context only when it is part of this enrolment's plan; anything else is ignored.
        exerciseId:
          typeof body.exerciseId === "string" && (enrollment.planItems ?? []).some((p) => p.exerciseId === body.exerciseId)
            ? body.exerciseId
            : undefined,
        priority,
      }, enrollment.session);
    } catch (error) {
      // DB partial unique index: one active request per student per session (race-safe)
      if (isUniqueViolation(error)) {
        return NextResponse.json(
          { success: false, error: "You already have an active help request. Please wait for it to be resolved.", code: HELP_ALREADY_OPEN },
          { status: 409 }
        );
      }
      throw error;
    }

    await auditCreate(user.id, user.name ?? "", user.role as Role, "HelpRequest", helpRequest.id,
      { enrollmentId: sessionEnrollmentId, priority }, enrollment.centreId, clientIp(request));

    return NextResponse.json(
      {
        success: true,
        data: helpRequest,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating help request:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create help request" },
      { status: 500 }
    );
  }
}
