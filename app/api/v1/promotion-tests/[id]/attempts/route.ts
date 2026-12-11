// @featuretrace:gamification — Promotion test pays XP via awardXP (idempotent per attempt).
// Layer: router
// Related: lib/gamification-utils.ts
// @featuretrace:level-test-integrity — Staff record a Level Test; one attempt at a time, cooldown after a fail; families never see per-question marking.
// Layer: router
// Data flow: tutor's promote screen → POST (lock placement, retryBlock, grade, promote, XP, notify, audit); GET → publicAttempt for non-staff (centre-scoped)
// Related: lib/academic/promotion-attempt.ts
// Tests: tests/api/level-test-integrity.test.ts
// @featuretrace:tutor-student-scope — Level Test attempts: staff see and record for the students studentReadWhere allows (AUD-logic-3).
// Layer: router
// Data flow: GET/POST /api/v1/promotion-tests/[id]/attempts → studentReadWhere / canReadStudent → AgePromotionAttempt (centre-scoped)
// Tests: tests/api/tutor-student-scope.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { awardXP } from "@/lib/gamification-utils";
import { promotionXp } from "@/lib/config/gamification";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { isEffectiveForCentre } from "@/lib/academic/curriculum";
import { notify } from "@/lib/notifications-db";
import type { Role } from "@prisma/client";
import { auditCreate } from "@/lib/audit";
import { publicAttempt, retryBlock } from "@/lib/academic/promotion-attempt";
import { canReadStudent, studentReadWhere } from "@/lib/tutor-student-access";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Determine the next AssessmentAge that is `monthsAhead` calendar months
 * ahead of the given (ageYear, ageMonth) combination.
 *
 * AssessmentAge months are stored as 1–12 within a year, so we roll over at 12.
 */
async function findNextAssessmentAge(
  currentAgeYear: number,
  currentAgeMonth: number,
  monthsAhead: number
): Promise<{ id: string; ageYear: number; ageMonth: number; displayLabel: string } | null> {
  let targetMonth = currentAgeMonth + monthsAhead;
  let targetYear = currentAgeYear;

  while (targetMonth > 12) {
    targetMonth -= 12;
    targetYear += 1;
  }

  return prisma.assessmentAge.findFirst({
    where: { ageYear: targetYear, ageMonth: targetMonth, isActive: true },
    select: {
      id: true,
      ageYear: true,
      ageMonth: true,
      displayLabel: true,
    },
  });
}

/**
 * Auto-grade a set of student answers against the promotion test questions.
 * Returns { score, percentageScore }.
 *
 * Each question in the test's `questions` JSON array is expected to have:
 *   { id, text, type, options?, correctAnswer?, marks }
 *
 * Each student answer is expected to have:
 *   { questionId, answer }
 */
type TestQuestion = { id: string; correctAnswer?: string | number | null; marks?: number; points?: number };
type StudentAnswer = { questionId: string; answer: string | number | null };
type GradedAnswer = { questionId: string; answer: string | number | null; isCorrect: boolean; marksAwarded: number };

function autoGrade(
  questions: TestQuestion[],
  answers: StudentAnswer[],
  totalMarks: number
): { score: number; percentageScore: number; gradedAnswers: GradedAnswer[] } {
  const answerMap = new Map<string, string | number | null>(answers.map((a) => [a.questionId, a.answer]));

  let rawScore = 0;
  const gradedAnswers: GradedAnswer[] = [];

  for (const question of questions) {
    const studentAnswer = answerMap.get(question.id) ?? null;
    const correctAnswer = question.correctAnswer ?? null;
    const marks = question.marks ?? question.points ?? 1;

    let isCorrect = false;

    if (studentAnswer !== null && correctAnswer !== null) {
      // Normalise to string and compare case-insensitively
      const normalised = String(studentAnswer).trim().toLowerCase();
      const expected = String(correctAnswer).trim().toLowerCase();
      isCorrect = normalised === expected;
    }

    const marksAwarded = isCorrect ? marks : 0;
    rawScore += marksAwarded;

    gradedAnswers.push({
      questionId: question.id,
      answer: studentAnswer,
      isCorrect,
      marksAwarded,
      // correctAnswer deliberately not stored: attempts are readable by students/parents
    });
  }

  const percentageScore =
    totalMarks > 0 ? Math.round((rawScore / totalMarks) * 100 * 10) / 10 : 0;

  return { score: rawScore, percentageScore, gradedAnswers };
}

// ---------------------------------------------------------------------------
// GET /api/v1/promotion-tests/:id/attempts
// ---------------------------------------------------------------------------

/**
 * List attempts for a promotion test.
 *
 * - STUDENT: only their own attempts are returned (no permission check beyond auth).
 * - TEACHER / ADMIN (STUDENT_PLACEMENT_VIEW): all attempts for the test, with
 *   student information included.
 * - PARENT (STUDENT_PLACEMENT_VIEW_OWN): attempts for their children.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: promotionTestId } = await params;

  const canViewAll = hasPermission(session, Permissions.STUDENT_PLACEMENT_VIEW);
  const canViewOwn = hasPermission(
    session,
    Permissions.STUDENT_PLACEMENT_VIEW_OWN
  );

  if (!canViewAll && !canViewOwn) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Verify the promotion test exists
    const test = await prisma.agePromotionTest.findUnique({
      where: { id: promotionTestId },
      select: { id: true },
    });

    if (!test) {
      return NextResponse.json(
        { success: false, error: "Promotion test not found" },
        { status: 404 }
      );
    }

    const where: Record<string, unknown> = {
      promotionTestId,
    };

    // Multi-tenancy: always scope by centreId for non-super-admin
    if (user.role !== "SUPER_ADMIN") {
      where.centreId = user.centerId;
    }

    // Role-based scoping of which attempts are visible
    if (user.role === "STUDENT") {
      where.studentId = user.id;
    } else if (user.role === "PARENT") {
      // Parents may only see attempts belonging to their children
      const children = await prisma.user.findMany({
        where: { parentId: user.id },
        select: { id: true },
      });
      const childIds = children.map((c: { id: string }) => c.id);
      where.studentId = { in: childIds };
    } else {
      // Staff with STUDENT_PLACEMENT_VIEW: the centre's attempts; a tutor only their own students' while the
      // centre has that switch on (AUD-logic-3).
      where.student = await studentReadWhere(user);
    }

    const attempts = await prisma.agePromotionAttempt.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        placement: {
          select: {
            id: true,
            subject: true,
            currentLessonNumber: true,
            lessonsCompleted: true,
            status: true,
          },
        },
        gradedBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { startedAt: "desc" },
    });

    // Only staff see the marking: students and parents get the answers given, never right/wrong per question.
    const responseAttempts = canViewAll ? attempts : attempts.map(publicAttempt);

    return NextResponse.json({
      success: true,
      data: responseAttempts,
      total: responseAttempts.length,
    });
  } catch (error) {
    console.error("Error listing promotion test attempts:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// ---------------------------------------------------------------------------
// POST /api/v1/promotion-tests/:id/attempts
// ---------------------------------------------------------------------------

/**
 * Submit a promotion test attempt.
 *
 * Body:
 *   placementId  (required) - StudentAgeAssessment.id
 *   studentId?   (optional) - required when a TEACHER submits on behalf of student
 *   answers      (required) - [{questionId, answer}]
 *
 * Validation:
 *   - The placement must exist, be ACTIVE, and readyForPromotion must be true.
 *   - Staff only (SUPER_ADMIN, CENTER_ADMIN, CENTER_SUPERVISOR, TEACHER); studentId must be provided.
 *   - 409 while an earlier attempt at this level waits to be marked, or within
 *     PROMOTION_RETRY_COOLDOWN_HOURS of a FAILED one (lib/academic/promotion-attempt.ts).
 *
 * Auto-grading:
 *   - Performed immediately if test.isAutoGraded is true.
 *   - Outcome: PROMOTED (>= passingScore), LEVEL_SKIPPED (>= excellenceScore), FAILED (< passingScore).
 *   - If PROMOTED: advance 1 month in AssessmentAge.
 *   - If LEVEL_SKIPPED: advance 2 months in AssessmentAge.
 *   - Creates AgeAssessmentHistory record on promotion.
 *   - Awards XP to student on promotion (QUIZ_PERFECT if LEVEL_SKIPPED, QUIZ_COMPLETION if PROMOTED).
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: promotionTestId } = await params;

  // Staff record the Level Test on the student's behalf (the tutor's promote screen). A student never submits:
  // with per-attempt grading they could retry until a pass (audit C-M1).
  const isStaff = [
    "SUPER_ADMIN",
    "CENTER_ADMIN",
    "CENTER_SUPERVISOR",
    "TEACHER",
  ].includes(user.role);

  if (!isStaff) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { placementId, studentId: bodyStudentId, answers } = body;

    const studentId = bodyStudentId;

    // Validate required fields
    if (!placementId || !studentId || !answers) {
      return NextResponse.json(
        {
          success: false,
          error: "placementId, studentId, and answers are required",
        },
        { status: 400 }
      );
    }

    if (!Array.isArray(answers) || answers.length === 0) {
      return NextResponse.json(
        { success: false, error: "answers must be a non-empty array" },
        { status: 400 }
      );
    }

    // Fetch the promotion test
    const test = await prisma.agePromotionTest.findUnique({
      where: { id: promotionTestId },
      include: {
        assessmentAge: {
          select: {
            id: true,
            ageYear: true,
            ageMonth: true,
            displayLabel: true,
          },
        },
      },
    });

    if (!test) {
      return NextResponse.json(
        { success: false, error: "Promotion test not found" },
        { status: 404 }
      );
    }

    if (!test.isActive) {
      return NextResponse.json(
        { success: false, error: "This promotion test is not currently active" },
        { status: 400 }
      );
    }

    // Fetch and validate the placement
    const placement = await prisma.studentAgeAssessment.findUnique({
      where: { id: placementId },
      include: {
        currentAge: {
          select: {
            id: true,
            ageYear: true,
            ageMonth: true,
            displayLabel: true,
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

    // Ownership check: the placement must belong to the correct student
    if (placement.studentId !== studentId) {
      return NextResponse.json(
        { success: false, error: "Placement does not belong to this student" },
        { status: 400 }
      );
    }

    // The test must be for the level the student is currently at
    if (test.assessmentAgeId !== placement.currentAgeId) {
      return NextResponse.json(
        { success: false, error: "This promotion test is not for the student's current level" },
        { status: 400 }
      );
    }

    // Validate promotion test matches placement subject
    if (test.subject !== placement.subject) {
      return NextResponse.json(
        {
          success: false,
          error: `Promotion test subject (${test.subject}) does not match placement subject (${placement.subject})`,
        },
        { status: 400 }
      );
    }

    // The test must be the one the placement's centre uses: visible to it and not
    // superseded by a centre-authored test for the same level+subject.
    if (!(await isEffectiveForCentre("test", test, placement.centreId))) {
      return NextResponse.json(
        { success: false, error: "This promotion test is not the one used by the student's centre" },
        { status: 400 }
      );
    }

    // Multi-tenancy guard (staff and students alike; a transferred student's stale placement is rejected)
    if (user.role !== "SUPER_ADMIN") {
      if (placement.centreId !== user.centerId) {
        return NextResponse.json(
          {
            success: false,
            error: "Placement does not belong to your centre",
          },
          { status: 403 }
        );
      }
      // AUD-logic-3: another tutor's student, while the centre keeps tutors to their own.
      if (!(await canReadStudent(user, studentId))) {
        return NextResponse.json({ success: false, error: "Student not found" }, { status: 404 });
      }
    }

    // The placement must be ACTIVE
    if (placement.status !== "ACTIVE" && placement.status !== "PROMOTION_PENDING") {
      return NextResponse.json(
        {
          success: false,
          error: `Placement is not active (current status: ${placement.status})`,
        },
        { status: 400 }
      );
    }

    // The student must have mastered every lesson of the level (readyForPromotion, set by refreshLessonProgress)
    if (!placement.readyForPromotion) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Student has not completed all required lessons for this level and is not ready for promotion",
        },
        { status: 400 }
      );
    }

    // Determine centreId for the attempt record
    const centreId = placement.centreId;

    // Grade first (pure), so the attempt is written once, inside the transaction below (C-L2: no PENDING orphan).
    type Outcome = "PENDING" | "PROMOTED" | "LEVEL_SKIPPED" | "FAILED";
    let outcome: Outcome = "PENDING";
    let graded: { score: number; percentageScore: number; gradedAnswers: GradedAnswer[] } | null = null;
    let nextAge: { id: string; ageYear: number; ageMonth: number; displayLabel: string } | null = null;

    if (test.isAutoGraded) {
      graded = autoGrade(test.questions as TestQuestion[], answers, test.totalMarks);
      outcome =
        graded.percentageScore >= test.excellenceScore ? "LEVEL_SKIPPED"
        : graded.percentageScore >= test.passingScore ? "PROMOTED"
        : "FAILED";
      if (outcome === "PROMOTED" || outcome === "LEVEL_SKIPPED") {
        nextAge = await findNextAssessmentAge(
          placement.currentAge.ageYear,
          placement.currentAge.ageMonth,
          outcome === "LEVEL_SKIPPED" ? 2 : 1
        );
      }
    }

    const attempt = await prisma.$transaction(async (tx) => {
      // Lock the placement row while it is still ready at this level: a concurrent submit waits here, then sees
      // this one's attempt (cooldown or waiting) or finds the placement already promoted.
      const locked = await tx.studentAgeAssessment.updateMany({
        where: { id: placementId, readyForPromotion: true, currentAgeId: placement.currentAgeId },
        data: { readyForPromotion: true },
      });
      if (locked.count !== 1) throw new AlreadyPromotedError();

      const prior = await tx.agePromotionAttempt.findMany({
        where: { placementId, outcome: { in: ["PENDING", "FAILED"] }, promotionTest: { assessmentAgeId: placement.currentAgeId } },
        select: { outcome: true, gradedAt: true, submittedAt: true },
      });
      const block = retryBlock(prior, new Date());
      if (block) throw new RetryBlockedError(block.error);

      const now = new Date();
      const created = await tx.agePromotionAttempt.create({
        data: {
          studentId,
          placementId,
          promotionTestId,
          answers: graded ? graded.gradedAnswers : answers,
          outcome,
          startedAt: now,
          submittedAt: now,
          centreId,
          ...(graded && {
            score: graded.score,
            percentageScore: graded.percentageScore,
            promotedToAgeId: nextAge?.id ?? null,
            gradedAt: now,
          }),
        },
      });

      if ((outcome === "PROMOTED" || outcome === "LEVEL_SKIPPED") && nextAge && graded) {
        // Still under the row lock taken above, so this matches the same row.
        const advanced = await tx.studentAgeAssessment.updateMany({
          where: { id: placementId, readyForPromotion: true, currentAgeId: placement.currentAgeId },
          data: {
            currentAgeId: nextAge.id,
            currentLessonNumber: 1,
            lessonsCompleted: 0,
            readyForPromotion: false,
            status: "ACTIVE",
            placedAt: now,
            placedById: user.id,
          },
        });
        if (advanced.count !== 1) throw new AlreadyPromotedError();

        // Record the promotion in the audit history
        await tx.ageAssessmentHistory.create({
          data: {
            studentId,
            placementId,
            subject: placement.subject,
            fromAgeId: placement.currentAge.id,
            toAgeId: nextAge.id,
            changeType: outcome === "LEVEL_SKIPPED" ? "LEVEL_SKIPPED" : "PROMOTED",
            reason: `Auto-graded promotion test. Score: ${graded.percentageScore}%`,
            testScore: graded.score,
            changedById: user.id,
            centreId,
          },
        });

        // Award XP to the student (creates the profile if missing; idempotent per attempt)
        await awardXP(
          studentId,
          promotionXp(outcome),
          outcome === "LEVEL_SKIPPED"
            ? `Level skipped! Promoted from ${placement.currentAge.displayLabel} to ${nextAge.displayLabel}`
            : `Promoted from ${placement.currentAge.displayLabel} to ${nextAge.displayLabel}`,
          "PROMOTION_PASSED",
          tx,
          created.id
        );
      }

      return created;
    });

    await auditCreate(
      user.id, user.name ?? "", user.role as Role, "AgePromotionAttempt", attempt.id,
      { studentId, placementId, promotionTestId, outcome: attempt.outcome, percentageScore: attempt.percentageScore, promotedToAgeId: attempt.promotedToAgeId },
      centreId,
      clientIp(request),
    );

    // ── Notify student of promotion outcome ─────────────────────────────────
    // From the level the student was on (not the placement's first level) to the one they moved to.
    if ((attempt.outcome === "PROMOTED" || attempt.outcome === "LEVEL_SKIPPED") && nextAge) {
      try {
        await notify('ASSESSMENT_PROMOTED', attempt.studentId, {
          subject:   placement.subject,
          fromLevel: placement.currentAge.displayLabel,
          toLevel:   nextAge.displayLabel,
        });
      } catch {
        /* non-critical — swallow notification errors */
      }
    }

    // Reload the attempt with relations for the response
    const fullAttempt = await prisma.agePromotionAttempt.findUnique({
      where: { id: attempt.id },
      include: {
        student: {
          select: { id: true, name: true, email: true },
        },
        placement: {
          select: {
            id: true,
            subject: true,
            currentLessonNumber: true,
            lessonsCompleted: true,
            status: true,
            readyForPromotion: true,
            currentAge: {
              select: {
                id: true,
                ageYear: true,
                ageMonth: true,
                displayLabel: true,
              },
            },
          },
        },
      },
    });

    if (!fullAttempt) {
      return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
    }
    return NextResponse.json(
      { success: true, data: fullAttempt },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof AlreadyPromotedError) {
      return NextResponse.json(
        { success: false, error: "This placement was already promoted" },
        { status: 409 }
      );
    }
    if (error instanceof RetryBlockedError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 409 });
    }
    console.error("Error submitting promotion test attempt:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

class AlreadyPromotedError extends Error {}
class RetryBlockedError extends Error {}
