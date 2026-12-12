// @featuretrace:tutoring-plan — Create a tutoring session: students, group size, and every student's plan in one transaction.
// @featuretrace:booking-conflicts — Creating a session: a tutor or room overlap blocks (409); a student overlap needs allowOverlap.
// Layer: router
// Data flow: tutor planner → POST /api/academic/sessions/manage → effectiveCapacity → findConflicts (WF-10) → Session + StudentSessionEnrollment + generateSessionPlans (centre-scoped)
// Related: lib/tutoring/capacity.ts
//          lib/tutoring/booking-conflicts.ts
//          lib/tutoring/session-plan.ts
//          app/dashboard/tutor/planner/SessionPlannerClient.tsx
// Table: Session, StudentSessionEnrollment, SessionPlanItem
// Tests: tests/api/tutoring-plan-routes.test.ts, tests/api/tutoring-capacity-routes.test.ts, tests/api/booking-conflicts.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { SessionMode, SessionProvider, TuitionSubject, type Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { auditCreate } from "@/lib/audit";
import { centreTimezone, isHttpUrl, isOneOf, parseDate, tenancyErrorResponse, zonedTimeToUtc } from "@/lib/academic/route-helpers";
import { checkCapacity, capacityErrorMessage, effectiveCapacity, groupSizeWarnings } from "@/lib/tutoring/capacity";
import { loadTutoringSettings } from "@/lib/tutoring/session-capacity";
import { generateSessionPlans } from "@/lib/tutoring/session-plan";
import { acceptedWarnings, conflictRefusal, findConflicts } from "@/lib/tutoring/booking-conflicts";

const bad = (error: string, status = 400): NextResponse => NextResponse.json({ error }, { status });
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v.trim() : null);

/** "YYYY-MM-DDTHH:MM" wall-clock time in the centre's timezone → UTC instant. */
async function parseLocal(value: unknown, centreId: string): Promise<Date | null> {
  const m = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value) : null;
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  return zonedTimeToUtc(y, mo - 1, d, h, mi, await centreTimezone(centreId));
}

/** POST /api/academic/sessions/manage — create a session with its students and their plans. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user.centerId) return bad("Unauthorized", 401);
  const { user } = session;
  if (!hasPermission(session, Permissions.SESSION_CREATE)) return bad("Forbidden", 403);
  const centreId = user.centerId;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
    preventCentreIdInjection(body);
  } catch (error) {
    return tenancyErrorResponse(error) ?? bad("Invalid JSON");
  }

  const title = str(body.title);
  const sessionMode = body.sessionMode;
  const provider = body.provider ?? "OTHER";
  const meetingLink = str(body.meetingLink);
  const tutorId = str(body.tutorId) ?? (user.role === "TEACHER" ? user.id : null);
  const classId = str(body.classId);
  const start = body.startLocal !== undefined ? await parseLocal(body.startLocal, centreId) : parseDate(body.startTime);
  const end = body.endTime ? parseDate(body.endTime) : null;

  if (!title || !tutorId || !start) return bad("title, startTime and tutorId are required");
  if (!isOneOf(Object.values(SessionMode), sessionMode)) return bad("sessionMode must be PHYSICAL, ONLINE or HYBRID");
  if (!isOneOf(Object.values(SessionProvider), provider)) return bad("Invalid provider");
  if (sessionMode !== "PHYSICAL" && !meetingLink) return bad("meetingLink is required for online and hybrid sessions");
  if (sessionMode !== "PHYSICAL" && !isHttpUrl(meetingLink)) return bad("meetingLink must be an http(s) link"); // AUD-security-9 (B-L8)
  if (body.endTime && (!end || end <= start)) return bad("endTime must be after startTime");
  const minutesInput = body.lessonMinutes;
  if (minutesInput !== undefined && (!Number.isInteger(minutesInput) || (minutesInput as number) < 15 || (minutesInput as number) > 240)) {
    return bad("lessonMinutes must be 15–240");
  }
  if (user.role === "TEACHER" && tutorId !== user.id) return bad("Teachers can only create sessions for themselves", 403);

  const enrolInput = Array.isArray(body.studentEnrollments) ? (body.studentEnrollments as unknown[]) : [];
  const students: { studentId: string; subject: TuitionSubject | null }[] = [];
  for (const raw of enrolInput) {
    const e = (raw ?? {}) as Record<string, unknown>;
    const studentId = str(e.studentId);
    if (!studentId) return bad("Each student needs a studentId");
    if (e.subject !== undefined && e.subject !== null && !isOneOf(Object.values(TuitionSubject), e.subject)) {
      return bad(`Unknown subject: ${String(e.subject)}`);
    }
    students.push({ studentId, subject: (e.subject as TuitionSubject | null | undefined) ?? null });
  }
  if (new Set(students.map((s) => s.studentId)).size !== students.length) return bad("A student is listed twice");

  try {
    const tutor = await prisma.user.findUnique({ where: { id: tutorId }, select: { role: true, centerId: true } });
    if (!tutor || tutor.role !== "TEACHER" || tutor.centerId !== centreId) return bad("tutorId must be a teacher in your centre");
    for (const s of students) {
      const student = await prisma.user.findUnique({ where: { id: s.studentId }, select: { role: true, centerId: true } });
      if (!student || student.role !== "STUDENT" || student.centerId !== centreId) {
        return bad(`Student ${s.studentId} is not a student in your centre`);
      }
    }
    if (classId) {
      const cls = await prisma.classCohort.findUnique({ where: { id: classId }, select: { centreId: true } });
      if (!cls || cls.centreId !== centreId) return bad("Class not found", 404);
    }

    // Group size (lib/tutoring/capacity.ts): optional per-session override within the centre maximum
    const settings = await loadTutoringSettings(prisma, centreId);
    const maxStudents = body.maxStudents ?? null;
    if (
      maxStudents !== null &&
      (typeof maxStudents !== "number" || !Number.isInteger(maxStudents) || maxStudents < 1 || maxStudents > settings.maxGroupSize)
    ) {
      return bad(`maxStudents must be a whole number from 1 to ${settings.maxGroupSize}`);
    }
    const capacity = effectiveCapacity(settings, maxStudents);
    const check = checkCapacity({ current: 0, adding: students.length, capacity });
    if (!check.ok) return NextResponse.json({ error: capacityErrorMessage(check), capacity }, { status: 409 });

    const lessonMinutes = end
      ? Math.round((end.getTime() - start.getTime()) / 60_000)
      : typeof minutesInput === "number"
        ? minutesInput
        : settings.lessonMinutes;
    const endTime = end ?? new Date(start.getTime() + lessonMinutes * 60_000);

    // WF-10: nobody is booked into two sessions at once (tutor and room block; a student needs allowOverlap).
    const conflicts = await findConflicts(prisma, centreId, {
      start,
      end: endTime,
      tutorId,
      room: sessionMode === "ONLINE" ? null : str(body.physicalLocation),
      studentIds: students.map((s) => s.studentId),
    });
    const timeZone = await centreTimezone(centreId);
    const refusal = conflictRefusal(conflicts, timeZone, body.allowOverlap === true);
    if (refusal) return NextResponse.json(refusal, { status: 409 });
    const overlapAccepted = acceptedWarnings(conflicts, timeZone);

    const { created, planWarnings } = await prisma.$transaction(async (tx) => {
      const s = await tx.session.create({
        data: {
          title,
          description: str(body.description),
          provider,
          sessionMode,
          meetingLink: sessionMode === "PHYSICAL" ? null : meetingLink,
          physicalLocation: sessionMode === "ONLINE" ? null : str(body.physicalLocation),
          startTime: start,
          endTime,
          duration: lessonMinutes,
          tutorId,
          classId,
          maxStudents,
          status: "SCHEDULED",
          centreId,
        },
      });
      const enrolments = students.length
        ? await tx.studentSessionEnrollment.createManyAndReturn({
            data: students.map((st) => ({ sessionId: s.id, studentId: st.studentId, centreId })),
            select: { id: true, studentId: true },
          })
        : [];
      const plan = await generateSessionPlans(tx, {
        centreId,
        lessonMinutes,
        students: students.map((st) => {
          const enrolment = enrolments.find((e) => e.studentId === st.studentId);
          // Created from the same list in this transaction; a miss is a bug, so roll back rather than write a bad FK.
          if (!enrolment) throw new Error(`Enrolment missing for student ${st.studentId}`);
          return { enrollmentId: enrolment.id, studentId: st.studentId, subject: st.subject };
        }),
      });
      const full = await tx.session.findUnique({
        where: { id: s.id },
        include: {
          studentEnrollments: {
            include: { student: { select: { id: true, name: true } }, planItems: { orderBy: { order: "asc" } } },
          },
        },
      });
      return { created: full, planWarnings: plan.warnings };
    });
    if (!created) return bad("Failed to create session", 500);

    await auditCreate(
      user.id,
      user.name ?? "Unknown",
      user.role as Role,
      "Session",
      created.id,
      { title, tutorId, sessionMode, startTime: start, studentCount: students.length, lessonMinutes, ...(overlapAccepted.length > 0 && { overlapAccepted }) },
      centreId,
      clientIp(request),
    );

    return NextResponse.json({ ...created, warnings: [...groupSizeWarnings(capacity), ...planWarnings, ...overlapAccepted] }, { status: 201 });
  } catch (error) {
    console.error("Error creating session:", error);
    return bad("Failed to create session", 500);
  }
}
