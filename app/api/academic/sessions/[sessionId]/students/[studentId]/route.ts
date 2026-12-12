// @featuretrace:session-ended-edits — AUD-security-5 (B-M2): removing a student only undoes a booking (Scheduled, no work); 409 otherwise.
// Layer: router
// Data flow: DELETE → enrolmentRemoveBlock (session status, endedAt, wrapUpAt, report, _count of work) → 409 or delete + AuditLog (centre-scoped)
// Related: lib/tutoring/session-end.ts
// Tests: tests/api/session-ended-edits.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { auditUpdate, auditDelete } from "@/lib/audit";
import { Prisma, Role } from "@prisma/client";
import { enrolmentRemoveBlock } from "@/lib/tutoring/session-end";

const MAX_ENROLMENT_NOTES = 2000;
/** Characters of JSON (exercise content, assessment data) one enrolment PATCH may store. */
const MAX_ENROLMENT_JSON = 50_000;

// PATCH /api/sessions/[sessionId]/students/[studentId] - Update student enrollment
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string; studentId: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { sessionId, studentId } = await params;

  if (!hasPermission(session, Permissions.SESSION_MANAGE_STUDENTS)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    preventCentreIdInjection(body);

    const { courseId, lessonId, exerciseContent, assessmentData, notes, completed } = body;
    // AUD-security-9 (B-L12): each field typed and bounded before it is written.
    const idOk = (v: unknown) => v === undefined || v === null || typeof v === "string";
    const jsonOk = (v: unknown) => v === undefined || JSON.stringify(v).length <= MAX_ENROLMENT_JSON;
    if (
      !idOk(courseId) || !idOk(lessonId) ||
      (completed !== undefined && typeof completed !== "boolean") ||
      (notes !== undefined && notes !== null && (typeof notes !== "string" || notes.length > MAX_ENROLMENT_NOTES)) ||
      !jsonOk(exerciseContent) || !jsonOk(assessmentData)
    ) {
      return NextResponse.json(
        { error: `Check the fields: notes is text up to ${MAX_ENROLMENT_NOTES} characters, completed is true or false, ids are text` },
        { status: 400 }
      );
    }

    // Verify session exists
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

    // Get existing enrollment
    const existingEnrollment = await prisma.studentSessionEnrollment.findUnique({
      where: {
        sessionId_studentId: {
          sessionId,
          studentId,
        },
      },
      include: {
        student: {
          select: { id: true, name: true, centerId: true },
        },
      },
    });

    if (!existingEnrollment) {
      return NextResponse.json(
        { error: "Student enrollment not found" },
        { status: 404 }
      );
    }

    // Check center access
    if (
      user.role !== "SUPER_ADMIN" &&
      existingEnrollment.student.centerId !== user.centerId
    ) {
      return NextResponse.json(
        { error: "Student must belong to your center" },
        { status: 403 }
      );
    }

    // Verify course if provided
    if (courseId !== undefined) {
      if (courseId !== null) {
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
    }

    // Verify lesson if provided
    if (lessonId !== undefined && lessonId !== null) {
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

    // Build update data object
    const updateData: Prisma.StudentSessionEnrollmentUncheckedUpdateInput = {};
    if (courseId !== undefined) updateData.courseId = courseId;
    if (lessonId !== undefined) updateData.lessonId = lessonId;
    if (exerciseContent !== undefined) updateData.exerciseContent = exerciseContent ?? Prisma.DbNull;
    if (assessmentData !== undefined) updateData.assessmentData = assessmentData ?? Prisma.DbNull;
    if (notes !== undefined) updateData.notes = notes;
    if (completed !== undefined) updateData.completed = completed;

    // Update enrollment
    const updatedEnrollment = await prisma.studentSessionEnrollment.update({
      where: {
        sessionId_studentId: {
          sessionId,
          studentId,
        },
      },
      data: updateData,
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

    // Create audit log
    await auditUpdate(
      user.id,
      user.name || "Unknown",
      user.role as Role,
      "StudentSessionEnrollment",
      updatedEnrollment.id,
      {
        courseId: existingEnrollment.courseId,
        lessonId: existingEnrollment.lessonId,
        completed: existingEnrollment.completed,
      },
      updateData,
      liveSession.centreId,
      clientIp(request)
    );

    return NextResponse.json(updatedEnrollment);
  } catch (error) {
    console.error("Error updating student enrollment:", error);
    return NextResponse.json(
      { error: "Failed to update student enrollment" },
      { status: 500 }
    );
  }
}

// DELETE /api/sessions/[sessionId]/students/[studentId] - Remove student from session
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string; studentId: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { sessionId, studentId } = await params;

  if (!hasPermission(session, Permissions.SESSION_MANAGE_STUDENTS)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Verify session exists
    const liveSession = await prisma.session.findUnique({
      where: { id: sessionId },
      select: { id: true, tutorId: true, centreId: true, status: true },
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

    // Get existing enrollment
    const existingEnrollment = await prisma.studentSessionEnrollment.findUnique({
      where: {
        sessionId_studentId: {
          sessionId,
          studentId,
        },
      },
      include: {
        student: {
          select: { id: true, name: true, centerId: true },
        },
        // AUD-security-5 (B-M2): everything that would be deleted (or unlinked) with the enrolment.
        report: { select: { id: true } },
        _count: {
          select: {
            outcomes: true, tutorNotes: true, paperWork: true, exerciseAttempts: true,
            helpRequests: true, homeworkAssignments: true, presenceLogs: true, activityLogs: true,
          },
        },
      },
    });

    if (!existingEnrollment) {
      return NextResponse.json(
        { error: "Student enrollment not found" },
        { status: 404 }
      );
    }

    // Check center access
    if (
      user.role !== "SUPER_ADMIN" &&
      existingEnrollment.student.centerId !== user.centerId
    ) {
      return NextResponse.json(
        { error: "Student must belong to your center" },
        { status: 403 }
      );
    }

    // AUD-security-5 (B-M2): removal only undoes a booking; an ended session or any recorded work stays on the record.
    const block = enrolmentRemoveBlock(liveSession.status, existingEnrollment);
    if (block) return NextResponse.json({ error: block }, { status: 409 });

    // Delete enrollment (plan items, the only rows left to cascade, are the generated plan). The same rule is repeated in
    // the where, so a session started or work recorded since the check above deletes nothing (one statement, no race).
    const { count } = await prisma.studentSessionEnrollment.deleteMany({
      where: {
        id: existingEnrollment.id,
        session: { status: "SCHEDULED" },
        endedAt: null,
        wrapUpAt: null,
        report: { is: null },
        outcomes: { none: {} },
        tutorNotes: { none: {} },
        paperWork: { none: {} },
        exerciseAttempts: { none: {} },
        helpRequests: { none: {} },
        homeworkAssignments: { none: {} },
        presenceLogs: { none: {} },
        activityLogs: { none: {} },
      },
    });
    if (count !== 1) {
      return NextResponse.json({ error: "The session or this student's work changed meanwhile. Reload and try again." }, { status: 409 });
    }

    // Create audit log
    await auditDelete(
      user.id,
      user.name || "Unknown",
      user.role as Role,
      "StudentSessionEnrollment",
      existingEnrollment.id,
      {
        sessionId,
        studentId,
        studentName: existingEnrollment.student.name,
        courseId: existingEnrollment.courseId,
        lessonId: existingEnrollment.lessonId,
      },
      liveSession.centreId,
      clientIp(request)
    );

    return NextResponse.json({ message: "Student removed from session successfully" });
  } catch (error) {
    console.error("Error removing student from session:", error);
    return NextResponse.json(
      { error: "Failed to remove student from session" },
      { status: 500 }
    );
  }
}
