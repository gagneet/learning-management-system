// @featuretrace:tutoring-capacity — List/add/remove students in a session; adds reserve a seat first.
// @featuretrace:session-ended-edits — AUD-security-5 (B-L9): no adding a student once the session is Completed or Cancelled (409).
// @featuretrace:booking-conflicts — Adding a student: a student already in an overlapping session needs allowOverlap (409 otherwise).
// Layer: router
// Data flow: tutor/admin UI → POST /api/academic/sessions/[sessionId]/students → findConflicts (WF-10) → reserveSessionSeats → StudentSessionEnrollment (centre-scoped)
// Related: lib/tutoring/session-capacity.ts
//          lib/tutoring/booking-conflicts.ts
//          lib/tutoring/capacity.ts
//          lib/tutoring/session-end.ts (AUD-security-5: enrolmentAddBlock)
// Table: StudentSessionEnrollment
// Tests: tests/api/tutoring-capacity-routes.test.ts, tests/api/booking-conflicts.test.ts, tests/api/session-ended-edits.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { auditCreate } from "@/lib/audit";
import { Role } from "@prisma/client";
import { reserveSessionSeats, SessionFullError } from "@/lib/tutoring/session-capacity";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { acceptedWarnings, conflictRefusal, findConflicts } from "@/lib/tutoring/booking-conflicts";
import { enrolmentAddBlock } from "@/lib/tutoring/session-end";
import { sessionEnd } from "@/lib/tutoring/my-day";

// GET /api/sessions/[sessionId]/students - Get all students enrolled in a session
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

  if (!hasPermission(session, Permissions.SESSION_VIEW)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Get session first to check permissions
    const liveSession = await prisma.session.findUnique({
      where: { id: sessionId },
      select: { id: true, tutorId: true, centreId: true },
    });

    if (!liveSession) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (user.role !== "SUPER_ADMIN" && liveSession.centreId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Teachers can only view students in their own sessions
    if (
      user.role === "TEACHER" &&
      liveSession.tutorId !== user.id
    ) {
      return NextResponse.json(
        { error: "You can only view students in your own sessions" },
        { status: 403 }
      );
    }

    // Get all student enrollments for this session
    const enrollments = await prisma.studentSessionEnrollment.findMany({
      where: { sessionId },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
            centerId: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
        lesson: {
          select: {
            id: true,
            title: true,
            order: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    // Filter by center for non-super-admins
    const filteredEnrollments = user.role === "SUPER_ADMIN"
      ? enrollments
      : enrollments.filter((e) => e.student.centerId === user.centerId);

    return NextResponse.json(filteredEnrollments);
  } catch (error) {
    console.error("Error fetching session students:", error);
    return NextResponse.json(
      { error: "Failed to fetch session students" },
      { status: 500 }
    );
  }
}

// POST /api/sessions/[sessionId]/students - Add a student to an existing session
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { sessionId } = await params;

  if (!hasPermission(session, Permissions.SESSION_MANAGE_STUDENTS)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    preventCentreIdInjection(body);

    const { studentId, courseId, lessonId, exerciseContent, allowOverlap } = body;

    if (!studentId) {
      return NextResponse.json(
        { error: "studentId is required" },
        { status: 400 }
      );
    }

    // Verify session exists
    const liveSession = await prisma.session.findUnique({
      where: { id: sessionId },
      select: {
        id: true, tutorId: true, centreId: true, maxStudents: true,
        status: true, startTime: true, endTime: true, duration: true,
      },
    });

    if (!liveSession) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (user.role !== "SUPER_ADMIN" && liveSession.centreId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Teachers can only manage students in their own sessions
    if (
      user.role === "TEACHER" &&
      liveSession.tutorId !== user.id
    ) {
      return NextResponse.json(
        { error: "You can only manage students in your own sessions" },
        { status: 403 }
      );
    }

    // AUD-security-5 (B-L9): no joining a session that has ended or was cancelled.
    const addBlock = enrolmentAddBlock(liveSession.status);
    if (addBlock) return NextResponse.json({ error: addBlock }, { status: 409 });

    // Verify student exists and is a student
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, centerId: true, role: true },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    if (student.role !== "STUDENT") {
      return NextResponse.json(
        { error: "User is not a student" },
        { status: 400 }
      );
    }

    if (student.centerId !== liveSession.centreId) {
      return NextResponse.json(
        { error: "Student must belong to the session's center" },
        { status: 403 }
      );
    }

    // Verify course if provided
    if (courseId) {
      const course = await prisma.course.findUnique({
        where: { id: courseId },
        select: { centerId: true },
      });

      if (!course) {
        return NextResponse.json({ error: "Course not found" }, { status: 404 });
      }

      if (user.role !== "SUPER_ADMIN" && course.centerId !== user.centerId) {
        return NextResponse.json(
          { error: "Course must belong to your center" },
          { status: 403 }
        );
      }
    }

    // Verify lesson if provided
    if (lessonId) {
      const lesson = await prisma.lesson.findFirst({
        where: {
          id: lessonId,
          ...(user.role === "SUPER_ADMIN" ? {} : { module: { course: { centerId: user.centerId } } }),
        },
        select: { id: true },
      });

      if (!lesson) {
        return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
      }
    }

    // Check if student is already enrolled
    const existingEnrollment = await prisma.studentSessionEnrollment.findUnique({
      where: {
        sessionId_studentId: {
          sessionId,
          studentId,
        },
      },
    });

    if (existingEnrollment) {
      return NextResponse.json(
        { error: "Student is already enrolled in this session" },
        { status: 409 }
      );
    }

    // WF-10: is the student already in another session at this time? Warn unless the caller ticked "book anyway".
    let overlapAccepted: string[] = [];
    if (liveSession.status !== "CANCELLED") {
      const conflicts = await findConflicts(prisma, liveSession.centreId, {
        start: liveSession.startTime,
        end: sessionEnd(liveSession),
        studentIds: [studentId],
        excludeSessionId: liveSession.id,
      });
      if (conflicts.students.length > 0) {
        const timeZone = await centreTimezone(liveSession.centreId);
        const refusal = conflictRefusal(conflicts, timeZone, allowOverlap === true);
        if (refusal) return NextResponse.json(refusal, { status: 409 });
        overlapAccepted = acceptedWarnings(conflicts, timeZone);
      }
    }

    // Create enrollment while holding the session's seat lock, so concurrent adds cannot overfill it
    const enrollment = await prisma.$transaction(async (tx) => {
      await reserveSessionSeats(tx, {
        sessionId,
        centreId: liveSession.centreId,
        sessionOverride: liveSession.maxStudents,
        adding: 1,
      });
      return tx.studentSessionEnrollment.create({
        data: {
          sessionId,
          studentId,
          courseId: courseId || null,
          lessonId: lessonId || null,
          exerciseContent: exerciseContent || null,
          centreId: liveSession.centreId,
        },
        include: {
          student: {
            select: { id: true, name: true, email: true, avatar: true },
          },
          course: {
            select: { id: true, title: true, slug: true },
          },
          lesson: {
            select: { id: true, title: true, order: true },
          },
        },
      });
    });

    // Create audit log
    await auditCreate(
      user.id,
      user.name || "Unknown",
      user.role as Role,
      "StudentSessionEnrollment",
      enrollment.id,
      {
        sessionId,
        studentId,
        studentName: enrollment.student.name,
        courseId,
        lessonId,
        ...(overlapAccepted.length > 0 && { overlapAccepted }),
      },
      liveSession.centreId,
      clientIp(request)
    );

    return NextResponse.json(overlapAccepted.length > 0 ? { ...enrollment, warnings: overlapAccepted } : enrollment, { status: 201 });
  } catch (error) {
    if (error instanceof SessionFullError) {
      return NextResponse.json({ error: error.message, capacity: error.capacity }, { status: 409 });
    }
    console.error("Error adding student to session:", error);
    return NextResponse.json(
      { error: "Failed to add student to session" },
      { status: 500 }
    );
  }
}
