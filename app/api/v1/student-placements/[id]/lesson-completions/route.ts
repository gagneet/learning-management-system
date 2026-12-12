import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, hasAnyPermission, Permissions } from "@/lib/rbac";
import { notify } from "@/lib/notifications-db";
import { isEffectiveForCentre } from "@/lib/academic/curriculum";
import type { Prisma, Role } from "@prisma/client";
import { auditUpdate } from "@/lib/audit";
import { refreshLessonProgress } from "@/lib/academic/lesson-progress";
import { payLessonMastery } from "@/lib/rewards/mastery";
import { awardBadgesFor } from "@/lib/rewards/badges";
import { markBlock, releaseClaim } from "@/lib/marking/ownership-db";

// @featuretrace:marking-ownership — Marking a submitted lesson (MARKED / NEEDS_REVISION): refused when the assessor owns it or someone else's draft holds it.
// Layer: router
// Data flow: TutorMarkingQueue → POST lesson-completions → markBlock (existing completion) → upsert → releaseClaim (centre-scoped)
// Related: lib/marking/ownership-db.ts
// AUD-security-7: a student's write lands only on a row that is still open (never on submitted or marked work).

// GET /api/v1/student-placements/:id/lesson-completions - Get lesson completions for a placement
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: placementId } = await params;

  const canViewAll = hasPermission(session, Permissions.STUDENT_PLACEMENT_VIEW);
  const canViewOwn = hasPermission(session, Permissions.STUDENT_PLACEMENT_VIEW_OWN);

  if (!canViewAll && !canViewOwn) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Fetch the placement to verify it exists and check access
    const placement = await prisma.studentAgeAssessment.findUnique({
      where: { id: placementId },
      select: {
        id: true,
        studentId: true,
        centreId: true,
        subject: true,
        student: {
          select: {
            parentId: true,
          },
        },
      },
    });

    if (!placement) {
      return NextResponse.json(
        { success: false, error: "Placement not found" },
        { status: 404 }
      );
    }

    // Multi-tenancy: non-SUPER_ADMIN must be in the same centre
    if (user.role !== "SUPER_ADMIN" && placement.centreId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // STUDENT: can only view their own placement completions
    if (user.role === "STUDENT" && placement.studentId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // PARENT: can only view their children's completions
    if (user.role === "PARENT") {
      const isChild = placement.student?.parentId === user.id;
      if (!isChild) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const completions = await prisma.ageLessonCompletion.findMany({
      where: { placementId },
      include: {
        lesson: {
          select: {
            id: true,
            subject: true,
            lessonNumber: true,
            title: true,
            difficultyScore: true,
            estimatedMinutes: true,
            curriculumCode: true,
            strandArea: true,
          },
        },
        gradedBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: {
        lesson: { lessonNumber: "asc" },
      },
    });

    return NextResponse.json({
      success: true,
      data: completions,
      total: completions.length,
    });
  } catch (error) {
    console.error("Error fetching lesson completions:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch lesson completions" },
      { status: 500 }
    );
  }
}

// POST /api/v1/student-placements/:id/lesson-completions - Record or update a lesson completion
const STUDENT_STATUSES = ["IN_PROGRESS", "SUBMITTED"];
const GRADER_STATUSES = ["NOT_STARTED", "IN_PROGRESS", "SUBMITTED", "MARKED", "COMPLETED", "NEEDS_REVISION"];
/** The statuses a student's write may replace: handed-in and marked work is the marker's. */
const STUDENT_OPEN_STATUSES = ["NOT_STARTED", "IN_PROGRESS", "NEEDS_REVISION"];
const LOCKED = "This lesson has been handed in or marked, so it can't be changed now.";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: placementId } = await params;

  // Either a grader (teacher/admin) or the student themselves can submit
  const canGrade = hasPermission(session, Permissions.LESSON_GRADE);
  const canViewOwn = hasPermission(session, Permissions.STUDENT_PLACEMENT_VIEW_OWN);

  if (!canGrade && !canViewOwn) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Fetch the placement to verify it exists and check access
    const placement = await prisma.studentAgeAssessment.findUnique({
      where: { id: placementId },
      select: {
        id: true,
        studentId: true,
        centreId: true,
        subject: true,
        lessonsCompleted: true,
        readyForPromotion: true,
        currentAgeId: true,
      },
    });

    if (!placement) {
      return NextResponse.json(
        { success: false, error: "Placement not found" },
        { status: 404 }
      );
    }

    // Multi-tenancy: non-SUPER_ADMIN must be in the same centre
    if (user.role !== "SUPER_ADMIN" && placement.centreId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Parents can view but never submit work
    if (user.role === "PARENT") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // STUDENT: can only submit completions for their own placement, and cannot grade
    if (user.role === "STUDENT") {
      if (placement.studentId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const body = await request.json();
    const { lessonId, status, timeSpentMinutes, sessionId } = body;
    // Determine grading fields - only teachers/admins can grade
    const isGrader = canGrade && user.role !== "STUDENT";
    // Non-graders may only progress/submit; completion statuses count toward promotion.
    const allowedStatuses = isGrader ? GRADER_STATUSES : STUDENT_STATUSES;
    if (status && !allowedStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, error: `status must be one of: ${allowedStatuses.join(", ")}` },
        { status: 400 }
      );
    }
    const score: unknown = isGrader ? body.score : undefined;
    const feedback: unknown = isGrader ? body.feedback : undefined;

    // Validate required fields
    if (!lessonId || !status) {
      return NextResponse.json(
        { success: false, error: "lessonId and status are required" },
        { status: 400 }
      );
    }

    // Validate the lesson exists and belongs to the same subject/level as the placement
    const lesson = await prisma.ageAssessmentLesson.findUnique({
      where: { id: lessonId },
      select: {
        id: true,
        subject: true,
        lessonNumber: true,
        assessmentAgeId: true,
        centreId: true,
        difficultyScore: true,
      },
    });

    if (!lesson) {
      return NextResponse.json(
        { success: false, error: "Lesson not found" },
        { status: 404 }
      );
    }

    if (lesson.assessmentAgeId !== placement.currentAgeId) {
      return NextResponse.json(
        { success: false, error: "Lesson is not part of the student's current level" },
        { status: 400 }
      );
    }

    if (lesson.subject !== placement.subject) {
      return NextResponse.json(
        {
          success: false,
          error: `Lesson subject (${lesson.subject}) does not match placement subject (${placement.subject})`,
        },
        { status: 400 }
      );
    }

    // Must be the lesson the placement's centre actually uses (visible, not superseded).
    if (!(await isEffectiveForCentre("lesson", lesson, placement.centreId))) {
      return NextResponse.json(
        { success: false, error: "Lesson is not part of the student's centre curriculum" },
        { status: 400 }
      );
    }

    const key = { studentId_placementId_lessonId: { studentId: placement.studentId, placementId, lessonId } };
    const prior = await prisma.ageLessonCompletion.findUnique({ where: key, select: { id: true, status: true, maxScore: true } });

    // C-M2: a student never overwrites handed-in or marked work (the update below is conditional too).
    if (!isGrader && prior && !STUDENT_OPEN_STATUSES.includes(prior.status)) {
      return NextResponse.json({ success: false, error: LOCKED }, { status: 409 });
    }

    // C-L6: grader fields are typed and in range before they are stored.
    const maxScore = prior?.maxScore ?? 100;
    if (score !== undefined && !(typeof score === "number" && Number.isFinite(score) && score >= 0 && score <= maxScore)) {
      return NextResponse.json({ success: false, error: `score must be a number from 0 to ${maxScore}` }, { status: 400 });
    }
    if (feedback !== undefined && feedback !== null && typeof feedback !== "string") {
      return NextResponse.json({ success: false, error: "feedback must be text" }, { status: 400 });
    }
    if (timeSpentMinutes !== undefined && timeSpentMinutes !== null && !(Number.isInteger(timeSpentMinutes) && timeSpentMinutes >= 0)) {
      return NextResponse.json({ success: false, error: "timeSpentMinutes must be a whole number, 0 or more" }, { status: 400 });
    }
    // Only staff link a completion to a session, and only to one in the placement's centre.
    const linkSession = isGrader && sessionId !== undefined && sessionId !== null;
    if (linkSession && (typeof sessionId !== "string" || (await prisma.session.count({ where: { id: sessionId, centreId: placement.centreId } })) === 0)) {
      return NextResponse.json({ success: false, error: "Session not found in this centre" }, { status: 400 });
    }

    // WF-11: a grader's verdict on submitted work checks the owner and any other marker's draft first.
    const verdict = isGrader && (status === "MARKED" || status === "NEEDS_REVISION" || status === "COMPLETED");
    if (verdict) {
      // No completion row yet: still the owner check (no draft can exist for it).
      const block = await markBlock(user, "LESSON", prior?.id ?? null, placement.centreId);
      if (block) return NextResponse.json({ success: false, error: block.error }, { status: block.status });
    }

    // Build upsert data
    // Fields not sent stay as they were (marking keeps the student's time spent).
    const completionData: Record<string, unknown> = { status };
    if (timeSpentMinutes !== undefined) completionData.timeSpentMinutes = timeSpentMinutes;
    if (linkSession) completionData.sessionId = sessionId;

    if (score !== undefined) {
      completionData.score = score;
    }

    if (feedback !== undefined) {
      completionData.feedback = feedback;
    }

    // If status is MARKED (graded), record grading info
    if (status === "MARKED" && isGrader) {
      completionData.gradedById = user.id;
      completionData.gradedAt = new Date();
      if (!completionData.completedAt) {
        completionData.completedAt = new Date();
      }
    }

    // If student is submitting, mark startedAt/completedAt as appropriate
    if (status === "COMPLETED" || status === "SUBMITTED") {
      completionData.completedAt = new Date();
    }

    if (status === "IN_PROGRESS" && !completionData.startedAt) {
      completionData.startedAt = new Date();
    }

    const include = {
      lesson: { select: { id: true, subject: true, lessonNumber: true, title: true, difficultyScore: true } },
      gradedBy: { select: { id: true, name: true, role: true } },
    } satisfies Prisma.AgeLessonCompletionInclude;
    const create = {
      studentId: placement.studentId,
      placementId,
      lessonId,
      centreId: placement.centreId,
      startedAt: new Date(),
      ...completionData,
    } as Prisma.AgeLessonCompletionUncheckedCreateInput;

    let completion: Prisma.AgeLessonCompletionGetPayload<{ include: typeof include }>;
    try {
      completion = isGrader
        ? await prisma.ageLessonCompletion.upsert({ where: key, update: completionData, create, include })
        : prior
          ? // Conditional: a mark that lands after the read above leaves the row alone (P2025 → 409).
            await prisma.ageLessonCompletion.update({
              where: { ...key, status: { in: STUDENT_OPEN_STATUSES } },
              data: completionData,
              include,
            })
          : await prisma.ageLessonCompletion.create({ data: create, include });
    } catch (e) {
      // P2025: the row was handed in or marked meanwhile; P2002: a first write raced another.
      const code = (e as { code?: unknown } | null)?.code;
      if (!isGrader && (code === "P2025" || code === "P2002")) {
        return NextResponse.json({ success: false, error: LOCKED }, { status: 409 });
      }
      throw e;
    }

    if (verdict && prior) await releaseClaim("LESSON", prior.id);

    // Upsert: the before state isn't loaded; the after state says what was recorded.
    await auditUpdate(
      user.id, user.name ?? "", user.role as Role, "AgeLessonCompletion", completion.id,
      null,
      { placementId, lessonId, studentId: placement.studentId, status, score: completion.score, graded: status === "MARKED" && isGrader },
      placement.centreId,
      clientIp(request),
    );

    // If the lesson is now MARKED or COMPLETED, recount the level's lessons (and flag readiness for promotion).
    if (status === "MARKED" || status === "COMPLETED") {
      await refreshLessonProgress(placement);
    }
    // A grader marking the lesson at or above the mastery threshold pays "lesson mastered" once (Phase 6).
    if (status === "MARKED" && isGrader) {
      await payLessonMastery({
        studentId: placement.studentId,
        centreId: placement.centreId,
        completionId: completion.id,
        percentage: completion.percentageScore ?? (completion.score !== null && completion.maxScore ? (completion.score / completion.maxScore) * 100 : null),
        title: completion.lesson.title,
      });
    }
    // R2-6: after the recount (a finished level is flagged above), award any badge newly earned.
    if (status === "MARKED" || status === "COMPLETED") await awardBadgesFor(placement.studentId, placement.centreId);

    // ── Notify tutor when student submits a lesson for marking ──────────────
    if (status === "SUBMITTED" && user.role === "STUDENT") {
      const [placingTeacher, studentUser] = await Promise.all([
        prisma.studentAgeAssessment.findUnique({
          where: { id: placementId },
          select: { placedById: true },
        }),
        prisma.user.findUnique({ where: { id: placement.studentId }, select: { name: true } }),
      ]);
      if (placingTeacher?.placedById) {
        await notify('ASSESSMENT_LESSON_SUBMITTED', placingTeacher.placedById, {
          studentName:  studentUser?.name ?? "Student",
          studentId:    placement.studentId,
          subject:      placement.subject,
          lessonTitle:  completion.lesson.title,
          lessonNumber: completion.lesson.lessonNumber,
        });
      }
    }

    return NextResponse.json(
      { success: true, data: completion },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error recording lesson completion:", error);
    return NextResponse.json(
      { success: false, error: "Failed to record lesson completion" },
      { status: 500 }
    );
  }
}
