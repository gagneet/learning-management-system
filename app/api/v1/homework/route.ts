// @featuretrace:exercise-ownership — Homework list/assign; assigned exercises must be usable by the centre (course optional).
// Layer: router
// Data flow: tutor → POST /api/v1/homework → usableExerciseWhere → HomeworkAssignment (centre-scoped)
// Related: lib/exercises.ts
// Tests: tests/api/exercise-ownership.test.ts
// @featuretrace:homework-assign — AUD-ui-1: set homework for the tutor's students (ordered exercises, due day in the centre's zone), audited, students told once.
// Layer: router
// Data flow: AssignHomeworkForm → POST /api/v1/homework → homeworkFields → tutorStudentWhere + usableExerciseWhere → HomeworkAssignment + HomeworkExercise → auditCreate → notifyAll (centre-scoped)
// Related: lib/homework.ts, app/dashboard/tutor/homework/new/AssignHomeworkForm.tsx
// Tests: tests/api/homework-assign.test.ts
// NOT-11: each student's active parent is told too (CHILD_HOMEWORK_ASSIGNED, one per child), in the same notifyAll.
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { usableExerciseWhere } from "@/lib/exercises";
import { auth } from "@/lib/auth";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { auditCreate } from "@/lib/audit";
import { HomeworkStatus, Role } from "@prisma/client";
import { centreTimezone, isOneOf, tenancyErrorResponse } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { hasPermission, Permissions } from "@/lib/rbac";
import { tutorStudentWhere } from "@/lib/tutor-students";
import { canReadStudent, studentReadWhere } from "@/lib/tutor-student-access";
import { dayKeyInZone } from "@/lib/academic/timezone";
import { homeworkDueAt, homeworkFields } from "@/lib/homework";
import { createNotification } from "@/lib/notifications";
import { notifyAll } from "@/lib/notifications-db";

// GET /api/v1/homework - List homework assignments
export async function GET(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { searchParams } = new URL(request.url);

  const studentId = searchParams.get("studentId");
  const sessionEnrollmentId = searchParams.get("sessionEnrollmentId");
  const status = searchParams.get("status");
  const courseId = searchParams.get("courseId");

  try {
    // Build where clause based on role and filters
    const where: Prisma.HomeworkAssignmentWhereInput = {};

    let childIds: string[] = [];
    // Authorization
    if (user.role === "STUDENT") {
      where.studentId = user.id;
    } else if (user.role === "PARENT") {
      // Parents can see their children's homework
      const children = await prisma.user.findMany({
        where: { parentId: user.id },
        select: { id: true },
      });

      childIds = children.map((child) => child.id);
      where.studentId = { in: childIds };
    } else if (user.role !== "SUPER_ADMIN") {
      // ⚡ Bolt Optimization: Use direct centreId filter for multi-tenancy.
      // This ensures data isolation and avoids unnecessary joins or extra DB calls.
      where.centreId = user.centerId;
      // AUD-logic-3: a tutor reads only their own students while the centre has that switch on.
      where.student = await studentReadWhere(user);

      if (studentId && !(await canReadStudent(user, studentId))) {
        return NextResponse.json({ error: "Student not found" }, { status: 404 });
      }
    }

    // Apply filters. Parents may only narrow within their own children.
    if (studentId && user.role === "PARENT") {
      where.studentId = { in: childIds.includes(studentId) ? [studentId] : [] };
    } else if (studentId && user.role !== "STUDENT") {
      where.studentId = studentId;
    }

    if (sessionEnrollmentId) {
      where.sessionEnrollmentId = sessionEnrollmentId;
    }

    if (status) {
      if (!isOneOf(HomeworkStatus, status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      where.status = status;
    }

    if (courseId) {
      where.courseId = courseId;
    }

    const homework = await prisma.homeworkAssignment.findMany({
      where,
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
            slug: true,
          },
        },
        assignedBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
        sessionEnrollment: {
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
        exercise: {
          select: {
            id: true,
            title: true,
            exerciseType: true,
          },
        },
        _count: {
          select: {
            attempts: true,
          },
        },
      },
      orderBy: {
        dueDate: "asc",
      },
    });

    return NextResponse.json({
      success: true,
      data: homework,
    });
  } catch (error) {
    console.error("Error fetching homework:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch homework" },
      { status: 500 }
    );
  }
}

// POST /api/v1/homework - Set homework: one assignment per student, the exercises in order (AUD-ui-1)
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (!hasPermission(session, Permissions.HOMEWORK_MANAGE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  // Centre from the session only; a super admin without a centre has nowhere to set it.
  const centreId = user.centerId;
  if (!centreId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
    preventCentreIdInjection(body);
  } catch (e) {
    return tenancyErrorResponse(e) ?? NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const tz = await centreTimezone(centreId);
  const f = homeworkFields(body, dayKeyInZone(new Date(), tz));
  if ("error" in f) return NextResponse.json({ error: f.error }, { status: 400 });
  const { studentIds, exerciseIds, dueKey, notes } = f.data;

  // A tutor sets homework for their own students (My Students); centre leaders for any active student of the centre.
  const scope: Prisma.UserWhereInput = user.role === "TEACHER" ? tutorStudentWhere(user.id, centreId) : { role: "STUDENT", centerId: centreId };
  const [students, exercises] = await Promise.all([
    prisma.user.findMany({ where: { AND: [scope, { id: { in: studentIds }, deactivatedAt: null }] }, select: { id: true, name: true, parent: { select: { id: true, deactivatedAt: true } } } }),
    prisma.exercise.findMany({
      where: { id: { in: exerciseIds }, isActive: true, AND: [usableExerciseWhere(centreId)] },
      select: { id: true, title: true, maxScore: true },
    }),
  ]);
  if (students.length !== studentIds.length) {
    return NextResponse.json({ error: "One or more students aren't yours to set homework for." }, { status: 404 });
  }
  if (exercises.length !== exerciseIds.length) {
    return NextResponse.json({ error: "One or more exercises can't be used in your centre." }, { status: 404 });
  }

  const byId = new Map(exercises.map((e) => [e.id, e]));
  const totalMaxScore = exerciseIds.reduce((sum, id) => sum + (byId.get(id)?.maxScore ?? 0), 0);
  const dueDate = homeworkDueAt(dueKey, tz);
  const created = await prisma.$transaction(
    studentIds.map((studentId) =>
      prisma.homeworkAssignment.create({
        data: {
          centreId, studentId, exerciseId: exerciseIds[0], assignedById: user.id, dueDate, notes,
          status: "NOT_STARTED", totalMaxScore,
          exercises: { create: exerciseIds.map((exerciseId, order) => ({ exerciseId, order })) },
        },
        select: { id: true, studentId: true },
      })
    )
  );

  const ip = clientIp(request);
  await Promise.all(
    created.map((h) =>
      auditCreate(user.id, user.name ?? "", user.role as Role, "HomeworkAssignment", h.id,
        { studentId: h.studentId, exerciseIds, dueDate, notes }, centreId, ip)
    )
  );
  const first = byId.get(exerciseIds[0])!;
  const message = { tutorName: user.name ?? "Your tutor", exerciseTitle: first.title, more: exerciseIds.length - 1, due: formatInZone(dueDate, tz, "dayDate") };
  const studentById = new Map(students.map((s) => [s.id, s]));
  await notifyAll(created.flatMap((h) => {
    const student = studentById.get(h.studentId);
    const parent = student?.parent?.deactivatedAt === null ? student.parent : null;
    return [
      createNotification("HOMEWORK_ASSIGNED", h.studentId, { ...message, homeworkId: h.id }),
      ...(parent ? [createNotification("CHILD_HOMEWORK_ASSIGNED", parent.id, { ...message, studentName: student?.name ?? "your child", homeworkId: h.id })] : []),
    ];
  }));

  return NextResponse.json({ data: { count: created.length, ids: created.map((h) => h.id) } }, { status: 201 });
}
