// @featuretrace:skill-map — Saving a Starting Point Check or Listen-in Check sitting, and placing a student from one.
// Layer: service
// Data flow: POST /api/v1/skill-checks → gradeCheck (papers / listen-in) → SkillCheckResult; placeFromCheck → StudentAgeAssessment + AgeAssessmentHistory (centre-scoped)
// Related: app/api/v1/skill-checks/route.ts
//          lib/curriculum/papers.ts
//          lib/curriculum/listen-in.ts
// Tests: tests/api/skill-checks.test.ts
import type { Prisma } from "@prisma/client";
import { isSkillSubject } from "./index";
import { listenInCheck, scoreListenIn } from "./listen-in";
import { scoreStartingPoint, startingPointCheck, type StartingPointResult } from "./papers";
import { ageForYear, yearLabel, type SkillSubject } from "./terms";

export interface GradedCheck {
  kind: "STARTING_POINT" | "LISTEN_IN";
  code: string;
  subject: SkillSubject;
  yearLevel: number;
  answers: Prisma.InputJsonValue;
  score: number;
  total: number;
  percent: number;
  steps: { stepCode: string; correct: number; total: number }[];
  gaps: string[];
  recommendation: StartingPointResult["recommendation"] | null;
}

const isYear = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 10;

/**
 * Marks what was submitted. Returns an error message for anything that isn't a known check or a usable answer set;
 * answers to questions the paper doesn't have are dropped, and every value is cut to 200 characters.
 */
export function gradeCheck(input: { kind?: unknown; subject?: unknown; year?: unknown; form?: unknown; code?: unknown; answers?: unknown }): GradedCheck | string {
  if (input.kind === "LISTEN_IN") {
    const check = typeof input.code === "string" ? listenInCheck(input.code) : undefined;
    if (!check) return "Unknown Listen-in Check";
    if (!Array.isArray(input.answers)) return "answers must be a list of true or false";
    const marks = check.prompts.map((_, i) => (input.answers as unknown[])[i] === true);
    return { kind: "LISTEN_IN", code: check.code, subject: check.subject, yearLevel: check.year, answers: marks, ...scoreListenIn(check, marks), recommendation: null };
  }
  if (input.kind !== "STARTING_POINT") return "kind must be STARTING_POINT or LISTEN_IN";
  if (typeof input.subject !== "string" || !isSkillSubject(input.subject)) return "subject must be ENGLISH or MATHEMATICS";
  if (!isYear(input.year)) return "year must be a whole number from 0 (Foundation) to 10";
  if (input.form !== "A" && input.form !== "B") return "form must be A or B";
  if (!input.answers || typeof input.answers !== "object" || Array.isArray(input.answers)) return "answers must be an object of question id to answer";
  const paper = startingPointCheck(input.subject, input.year, input.form);
  const given = input.answers as Record<string, unknown>;
  const answers: Record<string, string> = {};
  for (const q of paper.questions) {
    const v = given[q.id];
    if (typeof v === "string" || typeof v === "number") answers[q.id] = String(v).slice(0, 200);
  }
  const r = scoreStartingPoint(paper, answers);
  return {
    kind: "STARTING_POINT", code: paper.code, subject: input.subject, yearLevel: input.year, answers,
    score: r.score, total: r.total, percent: r.percent, steps: r.steps, gaps: r.gaps, recommendation: r.recommendation,
  };
}

/** The year to start a student on after a Starting Point Check: the year below when the score says so, never below Foundation. */
export function startYear(result: Pick<GradedCheck, "yearLevel" | "recommendation">): number {
  return result.recommendation === "START_BELOW" ? Math.max(0, result.yearLevel - 1) : result.yearLevel;
}

export const placementNote = (r: Pick<GradedCheck, "code" | "score" | "total" | "percent" | "gaps">, year: number): string =>
  `Placed at ${yearLabel(year)} from ${r.code}: ${r.score} of ${r.total} (${r.percent}%).` + (r.gaps.length ? ` Start with ${r.gaps.join(", ")}.` : "");

/**
 * Creates the student's placement for the check's subject at `year`, with its history row. Refuses (returns null)
 * when the student already has a live placement in that subject: moving a placed student is the promote flow's job.
 */
export async function placeFromCheck(
  tx: Prisma.TransactionClient,
  args: { studentId: string; centreId: string; placedById: string; result: GradedCheck; year: number },
): Promise<{ id: string } | null> {
  const { studentId, centreId, placedById, result, year } = args;
  const existing = await tx.studentAgeAssessment.findUnique({
    where: { studentId_subject: { studentId, subject: result.subject } },
    select: { id: true, status: true },
  });
  if (existing && existing.status !== "ARCHIVED") return null;
  const age = await tx.assessmentAge.findFirst({ where: { ageYear: ageForYear(year), ageMonth: 1, isActive: true }, select: { id: true } });
  if (!age) return null;
  const note = placementNote(result, year);
  const data = {
    currentAgeId: age.id, currentLessonNumber: 1, lessonsCompleted: 0, placedById, placedAt: new Date(),
    placementMethod: "DIAGNOSTIC_TEST", placementNotes: note, status: "ACTIVE", readyForPromotion: false, centreId,
  };
  const placement = await tx.studentAgeAssessment.upsert({
    where: { studentId_subject: { studentId, subject: result.subject } },
    update: data,
    create: { ...data, studentId, subject: result.subject, initialAgeId: age.id },
    select: { id: true },
  });
  await tx.ageAssessmentHistory.create({
    data: {
      studentId, placementId: placement.id, subject: result.subject, fromAgeId: null, toAgeId: age.id,
      changeType: "INITIAL_PLACEMENT", reason: note, testScore: result.percent, changedById: placedById, centreId,
    },
  });
  return placement;
}
