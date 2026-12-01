// @featuretrace:tutoring-capacity — Create a session with its students; enforces group size and maxStudents.
// Layer: router
// Data flow: session planner → POST /api/academic/sessions/manage → effectiveCapacity → Session + StudentSessionEnrollment (centre-scoped)
// Related: lib/tutoring/capacity.ts
//          lib/tutoring/session-capacity.ts
// Table: Session, StudentSessionEnrollment
// Tests: tests/api/tutoring-capacity-routes.test.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { auditCreate } from "@/lib/audit";
import { Prisma, Role } from "@prisma/client";
import { parseDate } from "@/lib/academic/route-helpers";
import { checkCapacity, capacityErrorMessage, effectiveCapacity, groupSizeWarnings } from "@/lib/tutoring/capacity";
import { loadTutoringSettings } from "@/lib/tutoring/session-capacity";

interface EnrollmentInput {
  studentId: string;
  courseId?: string | null;
  lessonId?: string | null;
  exerciseContent?: Prisma.InputJsonValue | null;
}

// POST /api/sessions/manage - Create a new session with multiple student enrollments
export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  if (!hasPermission(session, Permissions.SESSION_CREATE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    preventCentreIdInjection(body);

    const {
      title,
      description,
      provider,
      sessionMode,
      meetingLink,
      physicalLocation,
      startTime,
      endTime,
      tutorId,
      classId,
      studentEnrollments,
      maxStudents,
    } = body;

    // Validate required fields
    if (!title || !provider || !sessionMode || !startTime || !tutorId) {
      return NextResponse.json(
        { error: "Missing required fields: title, provider, sessionMode, startTime, tutorId" },
        { status: 400 }
      );
    }

    // Validate provider
    const validProviders = ["TEAMS", "ZOOM", "CHIME", "OTHER"];
    if (!validProviders.includes(provider)) {
      return NextResponse.json(
        { error: "Invalid provider. Must be one of: TEAMS, ZOOM, CHIME, OTHER" },
        { status: 400 }
      );
    }

    // Validate session mode
    const validModes = ["ONLINE", "PHYSICAL"];
    if (!validModes.includes(sessionMode)) {
      return NextResponse.json(
        { error: "Invalid sessionMode. Must be ONLINE or PHYSICAL" },
        { status: 400 }
      );
    }

    // Validate mode-specific fields
    if (sessionMode === "ONLINE" && !meetingLink) {
      return NextResponse.json(
        { error: "meetingLink is required for ONLINE sessions" },
        { status: 400 }
      );
    }

    if (sessionMode === "PHYSICAL" && !physicalLocation) {
      return NextResponse.json(
        { error: "physicalLocation is required for PHYSICAL sessions" },
        { status: 400 }
      );
    }

    // Verify tutor exists and belongs to same center
    const tutor = await prisma.user.findUnique({
      where: { id: tutorId },
      select: { id: true, centerId: true, role: true },
    });

    if (!tutor) {
      return NextResponse.json({ error: "Tutor not found" }, { status: 404 });
    }

    if (user.role !== "SUPER_ADMIN" && tutor.centerId !== user.centerId) {
      return NextResponse.json(
        { error: "Tutor must belong to your center" },
        { status: 403 }
      );
    }

    if (tutor.role !== "TEACHER") {
      return NextResponse.json({ error: "Tutor must be a teacher" }, { status: 400 });
    }

    // Teachers can only schedule their own sessions
    if (user.role === "TEACHER" && tutorId !== user.id) {
      return NextResponse.json(
        { error: "Teachers can only create sessions for themselves" },
        { status: 403 }
      );
    }

    const parsedStart = parseDate(startTime);
    const parsedEnd = endTime ? parseDate(endTime) : null;
    if (!parsedStart || (endTime && !parsedEnd)) {
      return NextResponse.json({ error: "Invalid startTime or endTime" }, { status: 400 });
    }

    // If classId provided, verify it exists and belongs to same center
    if (classId) {
      const classExists = await prisma.classCohort.findUnique({
        where: { id: classId },
        select: { centreId: true },
      });

      if (!classExists) {
        return NextResponse.json({ error: "Class not found" }, { status: 404 });
      }

      if (user.role !== "SUPER_ADMIN" && classExists.centreId !== user.centerId) {
        return NextResponse.json(
          { error: "Class must belong to your center" },
          { status: 403 }
        );
      }
    }

    // Group size: optional per-session override within the centre maximum (lib/tutoring/capacity.ts)
    const tutoringSettings = await loadTutoringSettings(prisma, user.centerId!);
    if (
      maxStudents !== undefined &&
      maxStudents !== null &&
      (!Number.isInteger(maxStudents) || maxStudents < 1 || maxStudents > tutoringSettings.maxGroupSize)
    ) {
      return NextResponse.json(
        { error: `maxStudents must be a whole number from 1 to ${tutoringSettings.maxGroupSize}` },
        { status: 400 }
      );
    }
    const sessionMaxStudents: number | null = maxStudents ?? null;
    const capacity = effectiveCapacity(tutoringSettings, sessionMaxStudents);
    const requested = Array.isArray(studentEnrollments) ? studentEnrollments.length : 0;
    const capacityCheck = checkCapacity({ current: 0, adding: requested, capacity });
    if (!capacityCheck.ok) {
      return NextResponse.json({ error: capacityErrorMessage(capacityCheck), capacity }, { status: 409 });
    }

    // Validate student enrollments if provided
    if (studentEnrollments && Array.isArray(studentEnrollments)) {
      for (const enrollment of studentEnrollments) {
        const student = await prisma.user.findUnique({
          where: { id: enrollment.studentId },
          select: { id: true, centerId: true, role: true },
        });

        if (!student) {
          return NextResponse.json(
            { error: `Student ${enrollment.studentId} not found` },
            { status: 404 }
          );
        }

        if (student.role !== "STUDENT") {
          return NextResponse.json(
            { error: `User ${enrollment.studentId} is not a student` },
            { status: 400 }
          );
        }

        if (user.role !== "SUPER_ADMIN" && student.centerId !== user.centerId) {
          return NextResponse.json(
            { error: "All students must belong to your center" },
            { status: 403 }
          );
        }

        // Validate course and lesson if provided
        if (enrollment.courseId) {
          const course = await prisma.course.findUnique({
            where: { id: enrollment.courseId },
            select: { centerId: true },
          });

          if (!course) {
            return NextResponse.json(
              { error: `Course ${enrollment.courseId} not found` },
              { status: 404 }
            );
          }

          if (user.role !== "SUPER_ADMIN" && course.centerId !== user.centerId) {
            return NextResponse.json(
              { error: "All courses must belong to your center" },
              { status: 403 }
            );
          }
        }

        if (enrollment.lessonId) {
          const lesson = await prisma.lesson.findFirst({
            where: {
              id: enrollment.lessonId,
              ...(user.role === "SUPER_ADMIN" ? {} : { module: { course: { centerId: user.centerId } } }),
            },
            select: { id: true },
          });

          if (!lesson) {
            return NextResponse.json(
              { error: `Lesson ${enrollment.lessonId} not found` },
              { status: 404 }
            );
          }
        }
      }
    }

    // Create session with student enrollments in a transaction
    const newSession = await prisma.$transaction(async (tx) => {
      const createdSession = await tx.session.create({
        data: {
          title,
          description,
          provider,
          sessionMode,
          meetingLink: sessionMode === "ONLINE" ? meetingLink : null,
          physicalLocation: sessionMode === "PHYSICAL" ? physicalLocation : null,
          startTime: parsedStart,
          endTime: parsedEnd,
          tutorId,
          classId: classId || null,
          maxStudents: sessionMaxStudents,
          status: "SCHEDULED",
          centreId: user.centerId!,
        },
      });

      // Create student enrollments if provided
      if (studentEnrollments && Array.isArray(studentEnrollments) && studentEnrollments.length > 0) {
        await tx.studentSessionEnrollment.createMany({
          data: studentEnrollments.map((enrollment: EnrollmentInput) => ({
            sessionId: createdSession.id,
            studentId: enrollment.studentId,
            courseId: enrollment.courseId || null,
            lessonId: enrollment.lessonId || null,
            exerciseContent: enrollment.exerciseContent ?? undefined,
            centreId: user.centerId!,
          })),
        });
      }

      // Fetch the complete session with enrollments
      return await tx.session.findUnique({
        where: { id: createdSession.id },
        include: {
          studentEnrollments: {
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
          },
          class: {
            select: { id: true, name: true },
          },
        },
      });
    });

    if (!newSession) {
      return NextResponse.json(
        { error: "Failed to create session" },
        { status: 500 }
      );
    }

    // Create audit log
    await auditCreate(
      user.id,
      user.name || "Unknown",
      user.role as Role,
      "Session",
      newSession.id,
      {
        title: newSession.title,
        tutorId: newSession.tutorId,
        sessionMode: newSession.sessionMode,
        startTime: newSession.startTime,
        studentCount: newSession.studentEnrollments.length,
      },
      user.centerId,
      request.headers.get("x-forwarded-for") || undefined
    );

    return NextResponse.json({ ...newSession, warnings: groupSizeWarnings(capacity) }, { status: 201 });
  } catch (error) {
    console.error("Error creating session:", error);
    return NextResponse.json(
      { error: "Failed to create session" },
      { status: 500 }
    );
  }
}
