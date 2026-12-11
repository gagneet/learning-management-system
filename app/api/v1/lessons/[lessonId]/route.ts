// @featuretrace:exercise-ownership — Edit a level lesson, including which exercises belong to it (validated by exerciseLinkError).
// Layer: router
// Data flow: admin → PATCH /api/v1/lessons/[id] → setLessonExercises → Exercise.ageLessonId (centre-scoped)
// Related: lib/exercises.ts
// Tests: tests/api/exercise-ownership.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { setLessonExercises } from "@/lib/exercises";
import { hasPermission, Permissions } from "@/lib/rbac";
import { canEditCurriculumRow } from "@/lib/academic/curriculum";
import type { Role } from "@prisma/client";
import { auditUpdate } from "@/lib/audit";
import { withoutPlan } from "@/lib/curriculum/lesson-plan";

// ---------------------------------------------------------------------------
// PATCH /api/v1/lessons/:lessonId
// Updates editable fields on an AgeAssessmentLesson:
//   exerciseIds, curriculumCode, strandArea, description
//
// Platform lessons: SUPER_ADMIN only. Centre-authored lessons: staff of that
// centre holding ASSESSMENT_LEVEL_MANAGE (see lib/academic/curriculum.ts).
// ---------------------------------------------------------------------------

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ lessonId: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Row-level ownership is checked below once the lesson is loaded.
  if (!hasPermission(session, Permissions.ASSESSMENT_LEVEL_MANAGE)) {
    return NextResponse.json(
      { error: "Forbidden: insufficient permissions to update lessons" },
      { status: 403 }
    );
  }

  const { lessonId } = await params;

  if (!lessonId) {
    return NextResponse.json({ error: "lessonId is required" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { exerciseIds, curriculumCode, strandArea, description } = body as {
    exerciseIds?: string[];
    curriculumCode?: string | null;
    strandArea?: string | null;
    description?: string | null;
  };

  // At least one field must be provided
  const hasUpdate =
    exerciseIds !== undefined ||
    curriculumCode !== undefined ||
    strandArea !== undefined ||
    description !== undefined;

  if (!hasUpdate) {
    return NextResponse.json(
      { error: "At least one of exerciseIds, curriculumCode, strandArea, or description must be provided" },
      { status: 400 }
    );
  }

  // Validate exerciseIds if provided
  if (exerciseIds !== undefined) {
    if (!Array.isArray(exerciseIds)) {
      return NextResponse.json(
        { error: "exerciseIds must be an array of strings" },
        { status: 400 }
      );
    }
    for (const id of exerciseIds) {
      if (typeof id !== "string" || !id.trim()) {
        return NextResponse.json(
          { error: "All exerciseIds must be non-empty strings" },
          { status: 400 }
        );
      }
    }
  }

  try {
    // Verify the lesson exists
    const existing = await prisma.ageAssessmentLesson.findUnique({
      where: { id: lessonId },
      select: { id: true, assessmentAgeId: true, centreId: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Lesson not found" },
        { status: 404 }
      );
    }

    // Platform lessons: SUPER_ADMIN only. Centre lessons: that centre's staff.
    if (!canEditCurriculumRow(session, existing.centreId, "lesson")) {
      return NextResponse.json(
        { error: "Forbidden: insufficient permissions to update this lesson" },
        { status: 403 }
      );
    }

    // Build update payload — only include fields that were explicitly provided
    const updateData: {
      curriculumCode?: string | null;
      strandArea?: string | null;
      description?: string | null;
    } = {};

    if (curriculumCode !== undefined) {
      updateData.curriculumCode = curriculumCode?.trim() || null;
    }
    if (strandArea !== undefined) {
      updateData.strandArea = strandArea?.trim() || null;
    }
    if (description !== undefined) {
      updateData.description = description?.trim() || null;
    }

    const result = await prisma.$transaction(async (tx) => {
      if (exerciseIds !== undefined) {
        const linkError = await setLessonExercises(tx, existing, exerciseIds);
        if (linkError) return { linkError };
      }
      const updated = await tx.ageAssessmentLesson.update({
        where: { id: lessonId },
        data: updateData,
        include: { exercises: { select: { id: true }, orderBy: { sequenceOrder: "asc" } } },
      });
      return { updated };
    });
    if ("linkError" in result) {
      return NextResponse.json({ error: result.linkError }, { status: 400 });
    }
    const { exercises, ...lesson } = result.updated;
    const u = session.user;
    const { description: newDescription, ...codes } = updateData;
    await auditUpdate(
      u.id, u.name ?? "", u.role as Role, "AgeAssessmentLesson", lessonId,
      null,
      { ...codes, exerciseIds, descriptionChanged: newDescription !== undefined },
      existing.centreId ?? u.centerId ?? "PLATFORM",
      clientIp(request),
    );
    return NextResponse.json({ success: true, data: { ...lesson, exerciseIds: exercises.map((e) => e.id) } });
  } catch (error) {
    console.error("Error updating lesson:", error);
    return NextResponse.json(
      { error: "Failed to update lesson" },
      { status: 500 }
    );
  }
}

// ---------------------------------------------------------------------------
// GET /api/v1/lessons/:lessonId — fetch a single lesson visible to the caller's centre
// ---------------------------------------------------------------------------

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ lessonId: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { lessonId } = await params;

  try {
    const lesson = await prisma.ageAssessmentLesson.findUnique({
      where: { id: lessonId },
    });

    // Another centre's own lessons are invisible (404, not 403, to avoid confirming existence).
    const visible =
      session.user.role === "SUPER_ADMIN" || lesson?.centreId == null || lesson.centreId === session.user.centerId;
    if (!lesson || !visible) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: withoutPlan(lesson) });
  } catch (error) {
    console.error("Error fetching lesson:", error);
    return NextResponse.json({ error: "Failed to fetch lesson" }, { status: 500 });
  }
}
