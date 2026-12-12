// @featuretrace:tutoring-work-record — Tutor notes; a note on an enrolment is referenced (not copied) in the work record.
// Layer: router
// Data flow: tutor UI → POST /api/v1/tutor-notes → TutorNote + recordWork(TUTOR_NOTE) (centre-scoped)
// Related: lib/tutoring/work-record.ts
// Table: TutorNote, ActivityLog
// Tests: tests/api/tutoring-work-record.test.ts
// @featuretrace:tutor-student-scope — Notes list and create: staff read the students studentReadWhere allows (AUD-logic-3).
// Layer: router
// Data flow: GET/POST /api/v1/tutor-notes → studentReadWhere / canReadStudent → TutorNote (centre-scoped)
// Tests: tests/api/tutor-student-scope.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { recordWork } from "@/lib/tutoring/work-record";
import { auditCreate } from "@/lib/audit";
import { NoteVisibility, type Prisma, type Role } from "@prisma/client";
import { canReadStudent, studentReadWhere } from "@/lib/tutor-student-access";
import { isOneOf } from "@/lib/academic/route-helpers";
import { NOTE_MAX, NOTE_WRITERS } from "@/lib/tutor-notes";

// GET /api/v1/tutor-notes - List tutor notes
export async function GET(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { searchParams } = new URL(request.url);

  const studentId = searchParams.get("studentId");
  const sessionId = searchParams.get("sessionId");
  const visibility = searchParams.get("visibility");
  const tutorId = searchParams.get("tutorId");

  try {
    // Build where clause based on role and filters
    const where: Prisma.TutorNoteWhereInput = {};
    let childIds: string[] = [];

    // Authorization: Parents can only see EXTERNAL notes for their children
    if (user.role === "PARENT") {
      // Get parent's children
      const children = await prisma.user.findMany({
        where: { parentId: user.id },
        select: { id: true },
      });

      childIds = children.map((child) => child.id);
      where.studentId = { in: childIds };
      where.visibility = "EXTERNAL";
    } else if (user.role === "STUDENT") {
      // Students can only see EXTERNAL notes about themselves
      where.studentId = user.id;
      where.visibility = "EXTERNAL";
    } else if (user.role === "FINANCE_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    } else if (user.role !== "SUPER_ADMIN") {
      // Staff: their centre; a tutor only their own students while the centre has that switch on (AUD-logic-3).
      where.student = await studentReadWhere(user);
      if (studentId && !(await canReadStudent(user, studentId))) {
        return NextResponse.json({ error: "Student not found" }, { status: 404 });
      }
    }

    // Parents/students may narrow within what they're allowed to see
    if (studentId) {
      if (user.role === "STUDENT" && studentId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (user.role === "PARENT" && !childIds.includes(studentId)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      where.studentId = studentId;
    }

    if (sessionId) {
      where.enrollment = { sessionId };
    }

    if (visibility && !["PARENT", "STUDENT"].includes(user.role)) {
      if (!isOneOf(NoteVisibility, visibility)) {
        return NextResponse.json({ error: "Invalid visibility" }, { status: 400 });
      }
      where.visibility = visibility;
    }

    if (tutorId) {
      where.tutorId = tutorId;
    }

    const notes = await prisma.tutorNote.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        tutor: {
          select: {
            id: true,
            name: true,
            role: true,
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
              },
            },
          },
        },
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      data: notes,
    });
  } catch (error) {
    console.error("Error fetching tutor notes:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch tutor notes" },
      { status: 500 }
    );
  }
}

// POST /api/v1/tutor-notes - Create a new tutor note
export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  // Only teachers, supervisors, and admins can create notes
  if (!NOTE_WRITERS.includes(user.role as Role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      studentId,
      courseId,
      enrollmentId,
      visibility,
      content,
    } = body;

    // Validation
    if (typeof content === "string" && content.trim().length > NOTE_MAX) {
      return NextResponse.json({ success: false, error: `A note can be at most ${NOTE_MAX} characters` }, { status: 400 });
    }
    if (!studentId || typeof content !== "string" || !content.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: "studentId and content are required",
        },
        { status: 400 }
      );
    }

    // Verify valid visibility
    const validVisibility = ["INTERNAL", "EXTERNAL"];
    const finalVisibility = visibility || "INTERNAL";
    if (!validVisibility.includes(finalVisibility)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid visibility. Must be one of: ${validVisibility.join(", ")}`,
        },
        { status: 400 }
      );
    }

    // Verify student exists and access
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { centerId: true, role: true },
    });

    if (!student) {
      return NextResponse.json(
        { success: false, error: "Student not found" },
        { status: 404 }
      );
    }

    if (student.role !== "STUDENT") {
      return NextResponse.json(
        { success: false, error: "User is not a student" },
        { status: 400 }
      );
    }

    if (user.role !== "SUPER_ADMIN" && student.centerId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!(await canReadStudent(user, studentId))) {
      return NextResponse.json({ success: false, error: "Student not found" }, { status: 404 });
    }

    // AUD-security-9 (C-L5): a course named on the note is the student's centre's (its title comes back in the reply).
    if (courseId !== undefined && courseId !== null) {
      const course = typeof courseId === "string"
        ? await prisma.course.findFirst({ where: { id: courseId, centerId: student.centerId }, select: { id: true } })
        : null;
      if (!course) return NextResponse.json({ success: false, error: "Course not found" }, { status: 404 });
    }

    // Verify enrollment if provided
    if (enrollmentId) {
      const enrollmentExists = await prisma.studentSessionEnrollment.findUnique({
        where: { id: enrollmentId },
        select: { studentId: true },
      });

      if (!enrollmentExists || enrollmentExists.studentId !== studentId) {
        return NextResponse.json(
          { success: false, error: "Session enrollment not found" },
          { status: 404 }
        );
      }
    }

    // Create tutor note
    const note = await prisma.tutorNote.create({
      data: {
        studentId,
        tutorId: user.id,
        courseId,
        enrollmentId,
        visibility: finalVisibility,
        content,
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        tutor: {
          select: {
            id: true,
            name: true,
            role: true,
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
              },
            },
          },
        },
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
    });

    if (enrollmentId) {
      // The note text stays in TutorNote (visibility-controlled); the work record only points at it.
      await recordWork(prisma, {
        enrollmentId,
        type: "TUTOR_NOTE",
        activityId: note.id,
        details: { visibility: finalVisibility },
      });
    }

    // Audit who wrote a note about whom and its visibility — never the note text.
    await auditCreate(user.id, user.name ?? "", user.role as Role, "TutorNote", note.id,
      { studentId, enrollmentId: enrollmentId ?? null, visibility: finalVisibility },
      student.centerId ?? "PLATFORM", clientIp(request));

    return NextResponse.json(
      {
        success: true,
        data: note,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating tutor note:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create tutor note" },
      { status: 500 }
    );
  }
}
