import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { setLessonExercises } from "@/lib/exercises";
import type { Prisma, Role } from "@prisma/client";
import { parseLessonPlan, withPlan, withoutPlan } from "@/lib/curriculum/lesson-plan";
import { auditCreate, auditUpdate } from "@/lib/audit";

class ExerciseLinkError extends Error {}
import { hasPermission, Permissions } from "@/lib/rbac";
import { isUniqueViolation } from "@/lib/academic/route-helpers";
import {
  canEditCurriculumRow,
  curriculumOwnerFor,
  resolveLessons,
  visibleCurriculum,
} from "@/lib/academic/curriculum";

const isPlainObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const VALID_SUBJECTS = [
  "ENGLISH",
  "MATHEMATICS",
  "SCIENCE",
  "STEM",
  "READING",
  "WRITING",
];

// GET /api/v1/assessment-levels/:id/lessons - Get lessons for an assessment level
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject");

  try {
    // Verify the level exists
    const level = await prisma.assessmentAge.findUnique({ where: { id } });
    if (!level) {
      return NextResponse.json(
        { success: false, error: "Assessment level not found" },
        { status: 404 }
      );
    }

    // Active rows only: a centre copy switched off (Use the platform version, LP-5) must not hide the platform lesson.
    const where: Record<string, unknown> = { assessmentAgeId: id, isActive: true, ...visibleCurriculum(session.user.centerId) };

    if (subject) {
      if (!VALID_SUBJECTS.includes(subject)) {
        return NextResponse.json(
          {
            success: false,
            error: `Invalid subject. Must be one of: ${VALID_SUBJECTS.join(", ")}`,
          },
          { status: 400 }
        );
      }
      where.subject = subject;
    }

    // Centre-authored lessons supersede the platform lesson with the same number.
    const lessons = resolveLessons(
      await prisma.ageAssessmentLesson.findMany({
        where,
        orderBy: [{ subject: "asc" }, { lessonNumber: "asc" }],
      })
    );

    return NextResponse.json({
      success: true,
      data: lessons.map(withoutPlan),
      total: lessons.length,
    });
  } catch (error) {
    console.error("Error fetching lessons:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch lessons" },
      { status: 500 }
    );
  }
}

// POST /api/v1/assessment-levels/:id/lessons - Create or update a lesson in a level
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Platform lessons (centreId null) are SUPER_ADMIN-only; centre staff author their own centre's lessons.
  // SUPER_ADMIN may target a centre with ?centreId=; nobody sets ownership from the body.
  const owner = curriculumOwnerFor(session, new URL(request.url).searchParams.get("centreId"));
  if (!hasPermission(session, Permissions.ASSESSMENT_LEVEL_MANAGE) || !canEditCurriculumRow(session, owner, "lesson")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    // Verify the level exists
    const level = await prisma.assessmentAge.findUnique({ where: { id } });
    if (!level) {
      return NextResponse.json(
        { success: false, error: "Assessment level not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      subject,
      lessonNumber,
      title,
      description,
      learningObjectives,
      difficultyScore,
      estimatedMinutes,
      curriculumCode,
      strandArea,
      exerciseIds,
      contentData,
      plan,
    } = body;

    // Validate required fields
    if (!subject || lessonNumber === undefined || lessonNumber === null || !title) {
      return NextResponse.json(
        { success: false, error: "subject, lessonNumber, and title are required", ...(!title && { errors: ["title is required"] }) },
        { status: 400 }
      );
    }

    if (!VALID_SUBJECTS.includes(subject)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid subject. Must be one of: ${VALID_SUBJECTS.join(", ")}`,
        },
        { status: 400 }
      );
    }

    const parsedLessonNumber = parseInt(lessonNumber, 10);
    if (isNaN(parsedLessonNumber) || parsedLessonNumber < 1 || parsedLessonNumber > 25) {
      return NextResponse.json(
        { success: false, error: "lessonNumber must be between 1 and 25" },
        { status: 400 }
      );
    }

    // Auto-calculate difficultyScore if not provided: 30 to 100 scaled across 25 lessons
    const calculatedDifficultyScore =
      difficultyScore !== undefined && difficultyScore !== null
        ? difficultyScore
        : Math.round((parsedLessonNumber / 25) * 70 + 30);

    if (estimatedMinutes !== undefined && estimatedMinutes !== null && (!Number.isInteger(estimatedMinutes) || estimatedMinutes < 1 || estimatedMinutes > 240)) {
      return NextResponse.json({ success: false, error: "estimatedMinutes must be a whole number from 1 to 240" }, { status: 400 });
    }

    // One lesson per (level, subject, number, owner); NULLS NOT DISTINCT index backs this up.
    const existing = await prisma.ageAssessmentLesson.findFirst({
      where: { assessmentAgeId: id, subject, lessonNumber: parsedLessonNumber, centreId: owner },
      select: { id: true, estimatedMinutes: true, contentData: true },
    });

    // LP-5: a lesson plan (`plan`, or `contentData.lessonPlan`) is checked with parseLessonPlan; every problem goes back.
    const planInput = plan !== undefined ? plan : isPlainObject(contentData) ? contentData.lessonPlan : undefined;
    let content: Prisma.InputJsonValue | undefined = contentData ?? undefined;
    if (planInput !== undefined) {
      const checked = parseLessonPlan(planInput, estimatedMinutes ?? existing?.estimatedMinutes ?? 45);
      if (!checked.ok) {
        return NextResponse.json({ success: false, error: "Check the highlighted fields", errors: checked.errors }, { status: 400 });
      }
      content = withPlan(contentData ?? existing?.contentData, checked.plan);
    }

    const fields = {
      title,
      description: description ?? null,
      learningObjectives: learningObjectives ?? undefined,
      difficultyScore: calculatedDifficultyScore,
      estimatedMinutes: estimatedMinutes ?? undefined,
      curriculumCode: curriculumCode ?? null,
      strandArea: strandArea ?? null,
      contentData: content,
    };

    if (exerciseIds !== undefined && (!Array.isArray(exerciseIds) || exerciseIds.some((x: unknown) => typeof x !== "string"))) {
      return NextResponse.json({ success: false, error: "exerciseIds must be an array of strings" }, { status: 400 });
    }

    let lesson;
    try {
      lesson = await prisma.$transaction(async (tx) => {
        const row = existing
          ? await tx.ageAssessmentLesson.update({ where: { id: existing.id }, data: { ...fields, isActive: true } }) // a switched-off row comes back
          : await tx.ageAssessmentLesson.create({
              data: {
                ...fields,
                assessmentAgeId: id,
                subject,
                lessonNumber: parsedLessonNumber,
                centreId: owner,
                isActive: true,
              },
            });
        if (exerciseIds !== undefined) {
          const linkError = await setLessonExercises(tx, row, exerciseIds as string[]);
          if (linkError) throw new ExerciseLinkError(linkError);
        }
        return row;
      });
    } catch (error) {
      if (error instanceof ExerciseLinkError) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      }
      if (isUniqueViolation(error)) {
        return NextResponse.json(
          { success: false, error: "A lesson with this number already exists for this level and subject" },
          { status: 409 }
        );
      }
      if ((error as { code?: string }).code === "P2003") {
        return NextResponse.json({ success: false, error: "Unknown centreId" }, { status: 400 });
      }
      throw error;
    }

    const u = session.user;
    const auditState = { assessmentAgeId: id, subject, lessonNumber: parsedLessonNumber, title, centreId: owner };
    const auditCentre = owner ?? u.centerId ?? "PLATFORM";
    const ip = clientIp(request);
    if (existing) {
      await auditUpdate(u.id, u.name ?? "", u.role as Role, "AgeAssessmentLesson", lesson.id, null, auditState, auditCentre, ip);
    } else {
      await auditCreate(u.id, u.name ?? "", u.role as Role, "AgeAssessmentLesson", lesson.id, auditState, auditCentre, ip);
    }

    return NextResponse.json(
      { success: true, data: lesson },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating/updating lesson:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create or update lesson" },
      { status: 500 }
    );
  }
}
