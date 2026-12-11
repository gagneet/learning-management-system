// @featuretrace:level-test-integrity — Families never see a Level Test's answer key or per-question marking.
// Layer: router
// Data flow: GET test → publicQuestions() for students and parents: no answer, hint or explanation (centre-scoped)
// Related: lib/academic/promotion-attempt.ts
// Tests: tests/api/level-test-integrity.test.ts
// @featuretrace:level-test-edit — Edit a Level Test: super admin for the platform test, centre leaders for their centre's copy.
// Layer: router
// Data flow: PATCH → validateLevelTestEdit → platform row in place (SUPER_ADMIN) or the centre's copy (centre from the session); audited (centre-scoped)
// Related: lib/academic/level-test-edit.ts
//          lib/academic/curriculum.ts
// Tests: tests/api/level-test-edit.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { canEditCurriculumRow } from "@/lib/academic/curriculum";
import { changesResult, validateLevelTestEdit, type LevelTestPatch } from "@/lib/academic/level-test-edit";
import { isUniqueViolation } from "@/lib/academic/route-helpers";
import type { Prisma, Role } from "@prisma/client";
import { auditCreate, auditUpdate } from "@/lib/audit";
import { publicQuestions } from "@/lib/exercises";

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

const TEST_INCLUDE = {
  assessmentAge: { select: { id: true, ageYear: true, ageMonth: true, displayLabel: true, australianYear: true } },
  _count: { select: { attempts: true } },
} satisfies Prisma.AgePromotionTestInclude;

/**
 * PATCH /api/v1/promotion-tests/:id: edit a Level Test (AUD-ui-5).
 *
 * Who (lib/academic/curriculum.ts): a platform test (centreId null) is edited in place by SUPER_ADMIN only. A centre
 * user with PROMOTION_TEST_CREATE who edits the platform test gets their centre's own copy (created, or the switched-off
 * copy brought back) with the edit applied; it supersedes the platform test for that centre. If the centre already has
 * an active copy, that copy is the one to edit (409 with copyId). A centre's own test is
 * edited in place by its staff. Another centre's test is 404.
 *
 * Body (all optional, nothing else): title, description, questions, totalMarks (must equal the questions' marks),
 * passingScore (1–100), excellenceScore (≥ pass mark), timeLimit (1–300 minutes), isAutoGraded, isActive.
 * Questions may never carry hint/explanation (students read the test). Recorded attempts keep their own answers,
 * score and outcome; the questions and marks can't change while an attempt at the test waits to be marked (409).
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.PROMOTION_TEST_CREATE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const u = session.user;
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Send the changes as JSON." }, { status: 400 });
  }

  try {
    const existing = await prisma.agePromotionTest.findUnique({ where: { id } });
    // Another centre's own tests are invisible.
    if (!existing || (u.role !== "SUPER_ADMIN" && existing.centreId !== null && existing.centreId !== u.centerId)) {
      return NextResponse.json({ success: false, error: "Promotion test not found" }, { status: 404 });
    }

    // A centre user editing the platform test edits their centre's copy instead.
    // copyTo: the centre whose copy this edit goes to (undefined = edit in place; null = a centre user with no centre).
    const copyTo = existing.centreId === null && u.role !== "SUPER_ADMIN" ? (u.centerId ?? null) : undefined;
    if (!canEditCurriculumRow(session, copyTo === undefined ? existing.centreId : copyTo, "test")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const checked = validateLevelTestEdit(body, existing);
    if ("error" in checked) return NextResponse.json({ success: false, error: checked.error }, { status: 400 });
    const patch = checked.data;
    if (copyTo && patch.isActive === false) {
      return NextResponse.json(
        { success: false, error: "A centre can't switch off the platform Level Test. Edit it to make your centre's own copy." },
        { status: 400 },
      );
    }

    const copy = copyTo
      ? await prisma.agePromotionTest.findFirst({
          where: { assessmentAgeId: existing.assessmentAgeId, subject: existing.subject, centreId: copyTo },
        })
      : null;
    if (copy?.isActive) {
      return NextResponse.json(
        { success: false, error: "Your centre already has its own copy of this Level Test. Edit that one.", copyId: copy.id },
        { status: 409 },
      );
    }
    const target = copy ?? (copyTo ? null : existing);

    // A marker works from the test as it is now: don't move the questions or marks under an attempt being marked.
    // Bringing back a switched-off copy resets it to the platform test, so it counts as such a change.
    if (target && (copy || changesResult(patch))) {
      const waiting = await prisma.agePromotionAttempt.count({ where: { promotionTestId: target.id, outcome: "PENDING", gradedAt: null } });
      if (waiting > 0) {
        return NextResponse.json(
          { success: false, error: "A Level Test attempt is waiting to be marked. Mark it before changing the questions or marks." },
          { status: 409 },
        );
      }
    }

    // A copy starts from the platform test as it stands, with the edit on top.
    const base = {
      title: existing.title,
      description: existing.description,
      questions: existing.questions as Prisma.InputJsonValue,
      totalMarks: existing.totalMarks,
      passingScore: existing.passingScore,
      excellenceScore: existing.excellenceScore,
      timeLimit: existing.timeLimit,
      isAutoGraded: existing.isAutoGraded,
    };
    const ip = clientIp(request);

    if (copyTo && !copy) {
      const created = await prisma.agePromotionTest.create({
        data: { ...base, ...patch, isActive: true, centreId: copyTo, assessmentAgeId: existing.assessmentAgeId, subject: existing.subject },
        include: TEST_INCLUDE,
      });
      await auditCreate(
        u.id, u.name ?? "", u.role as Role, "AgePromotionTest", created.id,
        { copiedFrom: existing.id, centreId: copyTo, ...loggable(patch) },
        copyTo, ip,
      );
      return NextResponse.json({ success: true, data: created, copiedFrom: existing.id }, { status: 201 });
    }

    const row = copy ?? existing;
    const data = copy ? { ...base, ...patch, isActive: true } : patch;
    const updated = await prisma.agePromotionTest.update({ where: { id: row.id }, data, include: TEST_INCLUDE });
    const changed = loggable(patch);
    const before = Object.fromEntries(Object.keys(changed).map((k) => [k, row[k as keyof typeof row]]));
    await auditUpdate(
      u.id, u.name ?? "", u.role as Role, "AgePromotionTest", row.id,
      before, { ...changed, questionsChanged: patch.questions !== undefined },
      row.centreId ?? "PLATFORM", ip,
    );
    return NextResponse.json({ success: true, data: updated, ...(copy && { copiedFrom: existing.id }) });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ success: false, error: "Your centre's copy was just made. Reload and edit it." }, { status: 409 });
    }
    console.error("Error updating promotion test:", error);
    return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
  }
}

/** Never log the questions (they hold the answer key) or free-text descriptions. */
function loggable(patch: LevelTestPatch): Record<string, unknown> {
  const { questions: _q, description: _d, ...rest } = patch;
  return rest;
}
