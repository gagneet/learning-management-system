// @featuretrace:level-test-integrity — Families never see a Level Test's answer key or per-question marking.
// Layer: router
// Data flow: GET test → publicQuestions() for students and parents: no answer, hint or explanation (centre-scoped)
// Related: lib/academic/promotion-attempt.ts
// Tests: tests/api/level-test-integrity.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { canEditCurriculumRow } from "@/lib/academic/curriculum";
import type { Role } from "@prisma/client";
import { auditUpdate } from "@/lib/audit";
import { publicQuestions } from "@/lib/exercises";

const VALID_SUBJECTS = [
  "ENGLISH",
  "MATHEMATICS",
  "SCIENCE",
  "STEM",
  "READING",
  "WRITING",
] as const;

type TuitionSubject = (typeof VALID_SUBJECTS)[number];

/**
 * GET /api/v1/promotion-tests/:id
 *
 * Returns a promotion test by ID.
 * - STUDENT / PARENT: answer-key fields (correctAnswer, hint, explanation …) are stripped via publicQuestions()
 * - TEACHER / ADMIN: full question data including correct answers
 *
 * Permission: STUDENT_PLACEMENT_VIEW or STUDENT_PLACEMENT_VIEW_OWN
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

  // Both broad-view staff and students/parents (own-view) may access test details
  const canViewAll = hasPermission(session, Permissions.STUDENT_PLACEMENT_VIEW);
  const canViewOwn = hasPermission(
    session,
    Permissions.STUDENT_PLACEMENT_VIEW_OWN
  );

  if (!canViewAll && !canViewOwn) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const test = await prisma.agePromotionTest.findUnique({
      where: { id },
      include: {
        assessmentAge: {
          select: {
            id: true,
            ageYear: true,
            ageMonth: true,
            displayLabel: true,
            australianYear: true,
          },
        },
        _count: {
          select: { attempts: true },
        },
      },
    });

    // Another centre's own tests are invisible.
    const visible = user.role === "SUPER_ADMIN" || test?.centreId == null || test.centreId === user.centerId;
    if (!test || !visible) {
      return NextResponse.json(
        { success: false, error: "Promotion test not found" },
        { status: 404 }
      );
    }

    // Only staff may see the answer key: students and parents get the questions without the answer, hint or
    // explanation (publicQuestions, the same answer-key list as exercises).
    const questions = canViewAll ? test.questions : publicQuestions(test.questions);

    const responseData = {
      ...test,
      questions,
    };

    return NextResponse.json({ success: true, data: responseData });
  } catch (error) {
    console.error("Error fetching promotion test:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/v1/promotion-tests/:id
 *
 * Update an existing promotion test.
 * Permission: PROMOTION_TEST_CREATE
 *
 * Body (all optional):
 *   title, description, questions, totalMarks, passingScore,
 *   excellenceScore, timeLimit, isAutoGraded, isActive
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Row-level ownership is checked once the test is loaded.
  if (!hasPermission(session, Permissions.PROMOTION_TEST_CREATE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    // Ensure the test exists
    const existing = await prisma.agePromotionTest.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Promotion test not found" },
        { status: 404 }
      );
    }

    // Platform tests: SUPER_ADMIN only. Centre tests: that centre's staff.
    if (!canEditCurriculumRow(session, existing.centreId, "test")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const {
      title,
      description,
      questions,
      totalMarks,
      passingScore,
      excellenceScore,
      timeLimit,
      isAutoGraded,
      isActive,
    } = body;

    // Build update payload from provided fields only
    const updateData: Record<string, unknown> = {};

    if (title !== undefined) {
      if (typeof title !== "string" || title.trim() === "") {
        return NextResponse.json(
          { success: false, error: "title must be a non-empty string" },
          { status: 400 }
        );
      }
      updateData.title = title.trim();
    }

    if (description !== undefined) {
      updateData.description = description ?? null;
    }

    if (questions !== undefined) {
      if (!Array.isArray(questions) || questions.length === 0) {
        return NextResponse.json(
          { success: false, error: "questions must be a non-empty array" },
          { status: 400 }
        );
      }
      updateData.questions = questions;

      // Recompute totalMarks from questions if totalMarks is not explicitly provided
      if (totalMarks === undefined) {
        updateData.totalMarks = questions.reduce(
          (sum: number, q: { marks?: number; points?: number }) => sum + (q.marks ?? q.points ?? 1),
          0
        );
      }
    }

    if (totalMarks !== undefined) {
      if (typeof totalMarks !== "number" || totalMarks < 1) {
        return NextResponse.json(
          { success: false, error: "totalMarks must be a positive number" },
          { status: 400 }
        );
      }
      updateData.totalMarks = totalMarks;
    }

    if (passingScore !== undefined) {
      if (
        typeof passingScore !== "number" ||
        passingScore < 0 ||
        passingScore > 100
      ) {
        return NextResponse.json(
          { success: false, error: "passingScore must be between 0 and 100" },
          { status: 400 }
        );
      }
      updateData.passingScore = passingScore;
    }

    if (excellenceScore !== undefined) {
      if (
        typeof excellenceScore !== "number" ||
        excellenceScore < 0 ||
        excellenceScore > 100
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "excellenceScore must be between 0 and 100",
          },
          { status: 400 }
        );
      }
      updateData.excellenceScore = excellenceScore;
    }

    if (timeLimit !== undefined) {
      if (!Number.isInteger(timeLimit) || timeLimit <= 0) {
        return NextResponse.json({ success: false, error: "timeLimit must be a positive integer (minutes)" }, { status: 400 });
      }
      updateData.timeLimit = timeLimit;
    }

    if (isAutoGraded !== undefined) {
      updateData.isAutoGraded = Boolean(isAutoGraded);
    }

    if (isActive !== undefined) {
      updateData.isActive = Boolean(isActive);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid fields provided for update" },
        { status: 400 }
      );
    }

    const updated = await prisma.agePromotionTest.update({
      where: { id },
      data: updateData,
      include: {
        assessmentAge: {
          select: {
            id: true,
            ageYear: true,
            ageMonth: true,
            displayLabel: true,
            australianYear: true,
          },
        },
        _count: {
          select: { attempts: true },
        },
      },
    });

    // Never log questions (they hold the answer key) or free-text descriptions.
    const { questions: _q, description: _d, ...changed } = updateData;
    const before = Object.fromEntries(Object.keys(changed).map((k) => [k, existing[k as keyof typeof existing]]));
    const u = session.user;
    await auditUpdate(
      u.id, u.name ?? "", u.role as Role, "AgePromotionTest", id,
      before,
      { ...changed, questionsChanged: questions !== undefined },
      existing.centreId ?? u.centerId ?? "PLATFORM",
      clientIp(request),
    );

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error updating promotion test:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
