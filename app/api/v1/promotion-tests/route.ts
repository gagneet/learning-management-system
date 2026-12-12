// @featuretrace:level-test-edit — Add a Level Test: super admin for the platform, centre leaders for their centre (AUD-logic-4).
// Layer: router
// Data flow: Add form → POST → validateLevelTestCreate → agePromotionTest.create, owner from the session (centre-scoped)
// Related: lib/academic/level-test-edit.ts
//          app/admin/assessments/[levelId]/LevelTestEditForm.tsx
// Tests: tests/api/level-test-create.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { isUniqueViolation } from "@/lib/academic/route-helpers";
import type { Prisma, Role } from "@prisma/client";
import { auditCreate } from "@/lib/audit";
import {
  canEditCurriculumRow,
  curriculumOwnerFor,
  resolvePromotionTests,
  visibleCurriculum,
} from "@/lib/academic/curriculum";
import { TEST_SUBJECTS, validateLevelTestCreate } from "@/lib/academic/level-test-edit";
import { TERMS } from "@/lib/curriculum/terms";

const VALID_SUBJECTS = TEST_SUBJECTS;
type TuitionSubject = (typeof VALID_SUBJECTS)[number];

/**
 * GET /api/v1/promotion-tests
 *
 * List promotion tests, optionally filtered by assessmentAgeId, subject, isActive.
 * Permission: STUDENT_PLACEMENT_VIEW
 *
 * Query params:
 *   assessmentAgeId? - filter by assessment age level
 *   subject?         - filter by TuitionSubject
 *   isActive?        - "true" | "false"
 */
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!hasPermission(session, Permissions.STUDENT_PLACEMENT_VIEW)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { user } = session;
  const { searchParams } = new URL(request.url);

  const assessmentAgeId = searchParams.get("assessmentAgeId");
  const subjectFilter = searchParams.get("subject");
  const isActiveParam = searchParams.get("isActive");

  if (subjectFilter && !VALID_SUBJECTS.includes(subjectFilter as TuitionSubject)) {
    return NextResponse.json(
      { error: `Invalid subject. Must be one of: ${VALID_SUBJECTS.join(", ")}` },
      { status: 400 }
    );
  }

  try {
    const where: Prisma.AgePromotionTestWhereInput = { ...visibleCurriculum(user.centerId) };

    if (assessmentAgeId) {
      where.assessmentAgeId = assessmentAgeId;
    }

    if (subjectFilter) {
      where.subject = subjectFilter as TuitionSubject;
    }

    if (isActiveParam !== null) {
      where.isActive = isActiveParam === "true";
    }

    const tests = resolvePromotionTests(await prisma.agePromotionTest.findMany({
      where,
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
      orderBy: [
        { assessmentAge: { ageYear: "asc" } },
        { assessmentAge: { ageMonth: "asc" } },
        { subject: "asc" },
      ],
    }));

    return NextResponse.json({
      success: true,
      data: tests,
      total: tests.length,
    });
  } catch (error) {
    console.error("Error fetching promotion tests:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/v1/promotion-tests
 *
 * Create a Level Test (AUD-logic-4). Permission: PROMOTION_TEST_CREATE; platform tests (centre null) are SUPER_ADMIN
 * only, everyone else writes their own centre's test. SUPER_ADMIN may target a centre with ?centreId=; nobody sets
 * ownership from the body (a body naming `centreId` is 400).
 *
 * Body (checked by validateLevelTestCreate, the same rules as an edit):
 *   assessmentAgeId, subject, title, questions (required; no hint/explanation on a question)
 *   description?, passingScore? (1–100, default 70), excellenceScore? (≥ pass, default 90),
 *   timeLimit? (1–300 minutes, default 60), isAutoGraded? (default false), isActive? (default true)
 *   totalMarks? must equal the questions' marks (computed when left out)
 *
 * Returns 201 { success, data }; 404 for an unknown level; 409 if the owner already has a test for [level, subject].
 */
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const owner = curriculumOwnerFor(session, new URL(request.url).searchParams.get("centreId"));
  if (!hasPermission(session, Permissions.PROMOTION_TEST_CREATE) || !canEditCurriculumRow(session, owner, "test")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const checked = validateLevelTestCreate(await request.json().catch(() => null));
  if ("error" in checked) {
    return NextResponse.json({ success: false, error: checked.error }, { status: 400 });
  }
  const { data } = checked;

  try {
    const assessmentAge = await prisma.assessmentAge.findUnique({ where: { id: data.assessmentAgeId } });
    if (!assessmentAge) {
      return NextResponse.json({ success: false, error: "AssessmentAge not found" }, { status: 404 });
    }

    // One test per [assessmentAgeId, subject, owner]
    const existing = await prisma.agePromotionTest.findFirst({
      where: { assessmentAgeId: data.assessmentAgeId, subject: data.subject, centreId: owner },
    });
    if (existing) {
      return NextResponse.json(
        { success: false, error: `A ${TERMS.levelTest} already exists for this level and subject (id: ${existing.id})` },
        { status: 409 }
      );
    }

    const test = await prisma.agePromotionTest.create({ data: { ...data, centreId: owner } });

    const u = session.user;
    await auditCreate(
      u.id, u.name ?? "", u.role as Role, "AgePromotionTest", test.id,
      { assessmentAgeId: data.assessmentAgeId, subject: data.subject, title: test.title, totalMarks: test.totalMarks, passingScore: test.passingScore, centreId: owner },
      owner ?? u.centerId ?? "PLATFORM",
      clientIp(request),
    );

    return NextResponse.json({ success: true, data: test }, { status: 201 });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { success: false, error: `A ${TERMS.levelTest} already exists for this level and subject` },
        { status: 409 }
      );
    }
    if ((error as { code?: string }).code === "P2003") {
      return NextResponse.json({ success: false, error: "Unknown centreId" }, { status: 400 });
    }
    console.error("Error creating promotion test:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
