import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { usableExerciseWhere } from "@/lib/exercises";
import { auth } from "@/lib/auth";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { createAuditLog } from "@/lib/audit";
import { Role } from "@prisma/client";

interface BatchAssignment {
  studentId: string;
  courseId?: string;
  exerciseId: string;
  sessionEnrollmentId?: string;
  notes?: string;
  dueDate: string;
}

/**
 * ⚡ Bolt Optimization: Batch Homework Creation
 * Reduces multiple sequential API calls to a single database transaction.
 * Improves performance when assigning multiple exercises to multiple students.
 */
export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  // Only teachers, supervisors, and admins can create homework
  if (!["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "TEACHER"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();

    // Security check: Prevent centreId injection
    preventCentreIdInjection(body);

    const { assignments } = body as { assignments?: BatchAssignment[] };

    if (!assignments || !Array.isArray(assignments) || assignments.length === 0) {
      return NextResponse.json(
        { success: false, error: "Assignments array is required" },
        { status: 400 }
      );
    }

    if (assignments.some((a: BatchAssignment) => !a.studentId)) {
      return NextResponse.json({ success: false, error: "Every assignment needs a studentId" }, { status: 400 });
    }

    // Security check: Verify all students and courses belong to the same center
    const uniqueStudentIds = Array.from(new Set(assignments.map((a: BatchAssignment) => a.studentId).filter(Boolean)));
    const uniqueCourseIds = Array.from(new Set(assignments.map((a: BatchAssignment) => a.courseId).filter(Boolean)));

    const [students, courses] = await Promise.all([
      prisma.user.findMany({
        where: {
          id: { in: uniqueStudentIds as string[] },
          role: "STUDENT",
          deactivatedAt: null
        },
        select: { id: true, centerId: true }
      }),
      prisma.course.findMany({
        where: { id: { in: uniqueCourseIds as string[] } },
        select: { id: true, centerId: true }
      })
    ]);

    if (students.length !== uniqueStudentIds.length) {
      return NextResponse.json({ success: false, error: "One or more students not found or invalid" }, { status: 404 });
    }

    if (courses.length !== uniqueCourseIds.length) {
      return NextResponse.json({ success: false, error: "One or more courses not found" }, { status: 404 });
    }

    const studentMap = new Map(students.map(s => [s.id, s.centerId]));
    const courseMap = new Map(courses.map(c => [c.id, c.centerId]));

    // Batch must belong to a single center for data integrity and audit logging
    const targetCenterId = students[0].centerId;

    if (user.role !== "SUPER_ADMIN" && targetCenterId !== user.centerId) {
      return NextResponse.json({ success: false, error: "Forbidden: Target center mismatch" }, { status: 403 });
    }

    for (const a of assignments) {
      const studentCenterId = studentMap.get(a.studentId);
      const courseCenterId = a.courseId ? courseMap.get(a.courseId) : undefined;

      if (studentCenterId !== targetCenterId) {
        return NextResponse.json({ success: false, error: "Batch assignments must belong to the same center" }, { status: 400 });
      }

      if (a.courseId && courseCenterId !== studentCenterId) {
        return NextResponse.json({
          success: false,
          error: `Conflict: Student ${a.studentId} and course ${a.courseId} belong to different centers`
        }, { status: 400 });
      }
    }

    // Exercises and session enrollments must belong to the same centre
    const uniqueExerciseIds = Array.from(new Set(assignments.map((a: BatchAssignment) => a.exerciseId).filter(Boolean))) as string[];
    const uniqueEnrollmentIds = Array.from(new Set(assignments.map((a: BatchAssignment) => a.sessionEnrollmentId).filter(Boolean))) as string[];

    const [exercises, enrollments] = await Promise.all([
      prisma.exercise.findMany({
        where: { id: { in: uniqueExerciseIds }, AND: [usableExerciseWhere(targetCenterId)] },
        select: { id: true, maxScore: true },
      }),
      prisma.studentSessionEnrollment.findMany({
        where: { id: { in: uniqueEnrollmentIds }, centreId: targetCenterId },
        select: { id: true, studentId: true },
      }),
    ]);

    const exerciseMaxScore = new Map(exercises.map((e) => [e.id, e.maxScore]));
    const enrollmentStudent = new Map(enrollments.map((e) => [e.id, e.studentId]));

    for (const a of assignments) {
      if (!a.exerciseId || !exerciseMaxScore.has(a.exerciseId)) {
        return NextResponse.json({ success: false, error: `Exercise ${a.exerciseId} not found` }, { status: 404 });
      }
      if (a.sessionEnrollmentId && enrollmentStudent.get(a.sessionEnrollmentId) !== a.studentId) {
        return NextResponse.json({ success: false, error: `Session enrollment ${a.sessionEnrollmentId} not found for student` }, { status: 404 });
      }
      if (!a.dueDate || isNaN(new Date(a.dueDate).getTime())) {
        return NextResponse.json({ success: false, error: "Every assignment needs a valid dueDate" }, { status: 400 });
      }
    }

    // Prepare data for batch creation
    const homeworkData = assignments.map((a: BatchAssignment) => ({
      studentId: a.studentId,
      courseId: a.courseId || null,
      centreId: targetCenterId, // Derived from assignments
      exerciseId: a.exerciseId,
      sessionEnrollmentId: a.sessionEnrollmentId || null,
      notes: a.notes || null,
      dueDate: new Date(a.dueDate),
      assignedById: user.id,
      status: "NOT_STARTED" as const,
      totalMaxScore: exerciseMaxScore.get(a.exerciseId) ?? 0,
    }));

    // Perform batch creation
    const result = await prisma.homeworkAssignment.createMany({
      data: homeworkData,
    });

    // Create audit log for the batch operation
    await createAuditLog({
      userId: user.id,
      userName: user.name || "Unknown",
      userRole: user.role as Role,
      action: "CREATE",
      resourceType: "HomeworkAssignment",
      resourceId: "batch",
      afterState: { count: result.count, studentCount: assignments.length },
      centreId: targetCenterId, // Derived from assignments
      ipAddress: clientIp(request),
      metadata: { isBatch: true }
    });

    return NextResponse.json({
      success: true,
      count: result.count,
    }, { status: 201 });
  } catch (error) {
    console.error("Error creating batch homework:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create batch homework" },
      { status: 500 }
    );
  }
}
