// @featuretrace:promotion-readiness — DB side: the lessons each level has for a centre (centre rows replace platform rows), and
//                                     how many of them a placement has mastered at the student's pass mark.
// Layer: service
// Data flow: AgeAssessmentLesson (visibleCurriculum + resolveLessons) + AgeLessonCompletion + masteryRulesFor → lesson numbers / counts (centre-scoped)
// Related: lib/academic/promotion-readiness.ts, lib/academic/curriculum.ts, lib/tutoring/mastery-rules-db.ts
// Tests: tests/api/lesson-progress.test.ts, tests/api/promotion-readiness-db.test.ts
import type { TuitionSubject } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { resolveLessons, visibleCurriculum } from "@/lib/academic/curriculum";

export interface LevelRef {
  centreId: string;
  currentAgeId: string;
  subject: TuitionSubject;
}

export const levelKey = (p: LevelRef): string => `${p.centreId}|${p.currentAgeId}|${p.subject}`;

/** The active lesson numbers of each level+subject as each centre teaches it, keyed by levelKey. */
export async function levelLessonNumbers(refs: LevelRef[]): Promise<Map<string, Set<number>>> {
  const out = new Map<string, Set<number>>(refs.map((r) => [levelKey(r), new Set<number>()]));
  for (const centreId of new Set(refs.map((r) => r.centreId))) {
    const mine = refs.filter((r) => r.centreId === centreId);
    const rows = await prisma.ageAssessmentLesson.findMany({
      where: {
        isActive: true,
        AND: [visibleCurriculum(centreId), { assessmentAgeId: { in: [...new Set(mine.map((r) => r.currentAgeId))] }, subject: { in: [...new Set(mine.map((r) => r.subject))] } }],
      },
      select: { assessmentAgeId: true, subject: true, lessonNumber: true, centreId: true },
    });
    for (const l of resolveLessons(rows)) out.get(levelKey({ centreId, currentAgeId: l.assessmentAgeId, subject: l.subject }))?.add(l.lessonNumber);
  }
  return out;
}

/** Placements with `lessonsRequired`: how many lessons their current level has (what a progress card counts to). */
export async function withLessonsRequired<T extends LevelRef>(placements: T[]): Promise<(T & { lessonsRequired: number })[]> {
  const levels = await levelLessonNumbers(placements);
  return placements.map((p) => ({ ...p, lessonsRequired: levels.get(levelKey(p))?.size ?? 0 }));
}

/** levelKeys (of `refs`) whose level+subject has no active promotion test the centre can see. */
export async function levelsWithoutTest(refs: LevelRef[]): Promise<Set<string>> {
  const missing = new Set(refs.map(levelKey));
  for (const centreId of new Set(refs.map((r) => r.centreId))) {
    const mine = refs.filter((r) => r.centreId === centreId);
    const tests = await prisma.agePromotionTest.findMany({
      where: { isActive: true, AND: [visibleCurriculum(centreId), { assessmentAgeId: { in: [...new Set(mine.map((r) => r.currentAgeId))] }, subject: { in: [...new Set(mine.map((r) => r.subject))] } }] },
      select: { assessmentAgeId: true, subject: true },
    });
    for (const t of tests) missing.delete(levelKey({ centreId, currentAgeId: t.assessmentAgeId, subject: t.subject }));
  }
  return missing;
}
