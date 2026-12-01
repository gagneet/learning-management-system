import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import type { TuitionSubject } from "@prisma/client";

/**
 * Curriculum ownership (AgeAssessmentLesson, AgePromotionTest):
 * - centreId NULL  → platform curriculum, managed by SUPER_ADMIN only.
 * - centreId set   → centre-authored, visible only to that centre, and it
 *   supersedes the platform row with the same key for that centre
 *   (lessons: level+subject+lessonNumber; tests: level+subject).
 * AssessmentAge (the level scale itself) stays global.
 */

type CurriculumActor = { user: { role: string; centerId?: string | null } };
type CurriculumKind = "lesson" | "test";

/** Where-fragment: rows a centre can see (platform + its own). */
export function visibleCurriculum(centreId: string | null | undefined) {
  return centreId ? { OR: [{ centreId: null }, { centreId }] } : { centreId: null };
}

function preferCentreRows<T extends { centreId: string | null }>(rows: T[], key: (row: T) => string): T[] {
  const winner = new Map<string, T>();
  for (const row of rows) {
    const current = winner.get(key(row));
    if (!current || (current.centreId === null && row.centreId !== null)) winner.set(key(row), row);
  }
  return rows.filter((row) => winner.get(key(row)) === row); // keeps caller's ordering
}

/** Collapses rows already filtered by visibleCurriculum(centre) to the effective lesson per key. */
export function resolveLessons<
  T extends { assessmentAgeId: string; subject: string; lessonNumber: number; centreId: string | null },
>(rows: T[]): T[] {
  return preferCentreRows(rows, (r) => `${r.assessmentAgeId}|${r.subject}|${r.lessonNumber}`);
}

/** Collapses rows already filtered by visibleCurriculum(centre) to the effective test per key. */
export function resolvePromotionTests<T extends { assessmentAgeId: string; subject: string; centreId: string | null }>(
  rows: T[]
): T[] {
  return preferCentreRows(rows, (r) => `${r.assessmentAgeId}|${r.subject}`);
}

/** The effective active promotion test for a level+subject as seen by a centre. */
export function resolvePromotionTest(assessmentAgeId: string, subject: TuitionSubject, centreId: string) {
  return prisma.agePromotionTest.findFirst({
    where: { assessmentAgeId, subject, isActive: true, ...visibleCurriculum(centreId) },
    orderBy: { centreId: { sort: "asc", nulls: "last" } },
  });
}

/**
 * True when `row` is the curriculum row the centre should use: visible to it,
 * and (for platform rows) not superseded by an active centre-authored row.
 */
export async function isEffectiveForCentre(
  kind: CurriculumKind,
  row: { assessmentAgeId: string; subject: TuitionSubject; centreId: string | null; lessonNumber?: number },
  centreId: string
): Promise<boolean> {
  if (row.centreId !== null) return row.centreId === centreId;
  const key = { assessmentAgeId: row.assessmentAgeId, subject: row.subject, centreId, isActive: true };
  const overrides =
    kind === "lesson"
      ? await prisma.ageAssessmentLesson.count({ where: { ...key, lessonNumber: row.lessonNumber } })
      : await prisma.agePromotionTest.count({ where: key });
  return overrides === 0;
}

/** SUPER_ADMIN edits anything; others only their own centre's rows, with the right permission. */
export function canEditCurriculumRow(actor: CurriculumActor, rowCentreId: string | null, kind: CurriculumKind): boolean {
  if (actor.user.role === "SUPER_ADMIN") return true;
  const permission = kind === "lesson" ? Permissions.ASSESSMENT_LEVEL_MANAGE : Permissions.PROMOTION_TEST_CREATE;
  return (
    hasPermission(actor as Parameters<typeof hasPermission>[0], permission) &&
    rowCentreId !== null &&
    rowCentreId === actor.user.centerId
  );
}

/** Owner for a new row: SUPER_ADMIN → platform unless a centreId is requested; others → own centre. */
export function curriculumOwnerFor(actor: CurriculumActor, requestedCentreId?: unknown): string | null {
  if (actor.user.role === "SUPER_ADMIN") {
    return typeof requestedCentreId === "string" && requestedCentreId ? requestedCentreId : null;
  }
  return actor.user.centerId ?? null;
}
