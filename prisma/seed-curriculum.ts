// @featuretrace:skill-map — Seeds the Skill Map, its level lessons and exercises, Starting Point Checks and Level Tests.
// @featuretrace:lesson-plans — skillLessons puts a step's platform lesson plan in its lesson's contentData.
// Layer: seed
// Data flow: lib/curriculum (steps, papers, plans) → seedTree (English, Maths; band steps via seed-level-exercises) → SkillNode, SkillStep, StartingPointCheck, AgePromotionTest; skillLessons / skillExercise → prisma/seed.ts → AgeAssessmentLesson (centreId NULL, contentData.lessonPlan) + Exercise (global)
// Related: prisma/seed.ts
//          lib/curriculum/bands.ts
//          prisma/seed-level-exercises.ts
//          lib/curriculum/index.ts
//          lib/curriculum/papers.ts
// Tests: tests/api/seed-curriculum.test.ts
import type { ExerciseType, Prisma, PrismaClient } from "@prisma/client";
import { ALL_STEPS, SKILL_MAP, SKILL_SUBJECTS } from "../lib/curriculum";
import { CURRICULUM_VERSION, describeCode } from "../lib/curriculum/ac9";
import { levelTest, startingPointCheck } from "../lib/curriculum/papers";
import { lessonMinutes, withPlan, type LessonPlan } from "../lib/curriculum/lesson-plan";
import { PLATFORM_PLANS } from "../lib/curriculum/plans";
import { codeOf, stepExercise, stepsFor, type StepDef, type StrandDef, type TopicDef } from "../lib/curriculum/skill-map";
import { ageForYear, strandCode, topicCode, yearForAge, YEAR_LEVELS, yearLabel, type MapSubject, type SkillSubject } from "../lib/curriculum/terms";

export type Db = PrismaClient | Prisma.TransactionClient;

export interface SkillLesson {
  stepCode: string;
  lessonNumber: number;
  title: string;
  description: string;
  learningObjectives: { objective: string; bloomsLevel: string }[];
  curriculumCode: string;
  strandArea: string;
  difficultyScore: number;
  estimatedMinutes: number;
  /** { lessonPlan } when the step has a platform plan (LP-1). */
  contentData?: Prisma.InputJsonObject;
}

/**
 * The platform lessons for a subject at an assessment age: one per step, in teaching order. Ages outside
 * Foundation–Year 10 have none. The description quotes ACARA's wording for the first code (CC BY 4.0, see AC9_ATTRIBUTION).
 */
export function skillLessons(subject: SkillSubject, ageYear: number, plans: Readonly<Record<string, LessonPlan>> = PLATFORM_PLANS): SkillLesson[] {
  const year = yearForAge(ageYear);
  const steps = stepsFor(ALL_STEPS, subject, year);
  return steps.map((s, i) => {
    const topic = SKILL_MAP[subject].topics.find((t) => t.code === s.topic);
    const strand = SKILL_MAP[subject].strands.find((st) => st.code === topic?.strand);
    return {
      stepCode: codeOf(s),
      lessonNumber: i + 1,
      title: `${yearLabel(year)} — ${s.title}`,
      description: `${codeOf(s)} · ${topic?.title ?? s.topic}. Goal: ${s.goal}. Australian Curriculum v9.0 ${s.codes.join(", ")}: ${describeCode(s.codes[0]) ?? ""}`.trim(),
      learningObjectives: [{ objective: s.goal, bloomsLevel: "Application" }],
      curriculumCode: s.codes[0],
      strandArea: strand?.title ?? "",
      difficultyScore: Math.min(100, Math.round(((i + 1) / steps.length) * 60 + ageYear * 3)),
      estimatedMinutes: lessonMinutes(year),
      ...(plans[codeOf(s)] ? { contentData: withPlan(null, plans[codeOf(s)]) } : {}),
    };
  });
}

export interface SkillExercise {
  sequenceOrder: number;
  exerciseType: ExerciseType;
  title: string;
  instructions: string;
  questions: { question: string; options?: string[]; hint?: string; explanation?: string }[];
  expectedAnswers: { questionIndex: number; answer: number | string }[];
  maxScore: number;
  timeLimit: number;
  isAutoGradable: true;
  difficulty: "EASY" | "MEDIUM" | "HARD";
}

/** The Quick Check for the step taught by lesson `lessonIndex` (0-based) at an assessment age; null when there is no such step. */
export function skillExercise(subject: SkillSubject, ageYear: number, lessonIndex: number): SkillExercise | null {
  const year = yearForAge(ageYear);
  const step: StepDef | undefined = stepsFor(ALL_STEPS, subject, year)[lessonIndex];
  if (!step) return null;
  return {
    sequenceOrder: 1,
    ...stepExercise(step),
    maxScore: 10,
    timeLimit: year <= 2 ? 10 : 15,
    isAutoGradable: true,
    difficulty: year <= 2 ? "EASY" : year <= 5 ? "MEDIUM" : "HARD",
  };
}

/** A step as written to SkillStep: `year` is SkillStep.yearLevel (a band step's first year). */
export interface TreeStep {
  code: string;
  subject: MapSubject;
  topic: string;
  year: number;
  sequenceOrder: number;
  title: string;
  goal: string;
  codes: string[];
}

/** Creates or updates one subject's strands, topics and steps. Returns step code → id. Safe to run again. */
export async function seedTree(db: Db, subject: MapSubject, strands: StrandDef[], topics: TopicDef[], steps: TreeStep[]): Promise<Record<string, string>> {
  const strandIds: Record<string, string> = {};
  for (const [i, st] of strands.entries()) {
    const data = { subject, kind: "STRAND" as const, title: st.title, sequenceOrder: i + 1, parentId: null, isActive: true };
    const row = await db.skillNode.upsert({ where: { code: strandCode(subject, st.code) }, update: data, create: { ...data, code: strandCode(subject, st.code) } });
    strandIds[st.code] = row.id;
  }
  const topicIds: Record<string, string> = {};
  for (const [i, t] of topics.entries()) {
    const data = { subject, kind: "TOPIC" as const, title: t.title, sequenceOrder: i + 1, parentId: strandIds[t.strand], isActive: true };
    const row = await db.skillNode.upsert({ where: { code: topicCode(subject, t.code) }, update: data, create: { ...data, code: topicCode(subject, t.code) } });
    topicIds[t.code] = row.id;
  }
  const stepIds: Record<string, string> = {};
  for (const s of steps) {
    const data = {
      topicId: topicIds[s.topic], subject, yearLevel: s.year, sequenceOrder: s.sequenceOrder, title: s.title, goal: s.goal,
      curriculumCodes: s.codes, curriculumVersion: CURRICULUM_VERSION, isActive: true,
    };
    const row = await db.skillStep.upsert({ where: { code: s.code }, update: data, create: { ...data, code: s.code } });
    stepIds[s.code] = row.id;
  }
  return stepIds;
}

/** Creates or updates every English and Mathematics strand, topic and step. Returns step code → id. Safe to run again. */
export async function seedSkillMap(db: Db): Promise<Record<string, string>> {
  const stepIds: Record<string, string> = {};
  for (const subject of SKILL_SUBJECTS) {
    const { strands, topics } = SKILL_MAP[subject];
    const steps = YEAR_LEVELS.flatMap((year) =>
      stepsFor(ALL_STEPS, subject, year).map((s, i) => ({ code: codeOf(s), subject, topic: s.topic, year, sequenceOrder: i + 1, title: s.title, goal: s.goal, codes: s.codes })),
    );
    Object.assign(stepIds, await seedTree(db, subject, strands, topics, steps));
  }
  return stepIds;
}

/** Creates or updates both forms of the Starting Point Check for every year and subject. Returns how many. */
export async function seedStartingPointChecks(db: Db): Promise<number> {
  let n = 0;
  for (const subject of SKILL_SUBJECTS)
    for (const year of YEAR_LEVELS)
      for (const form of ["A", "B"] as const) {
        const p = startingPointCheck(subject, year, form);
        const data = {
          subject, yearLevel: year, form, title: p.title, instructions: p.instructions,
          questions: p.questions as unknown as Prisma.InputJsonValue, totalMarks: p.totalMarks, timeLimit: p.timeLimit, isActive: true,
        };
        await db.startingPointCheck.upsert({ where: { code: p.code }, update: data, create: { ...data, code: p.code } });
        n += 1;
      }
  return n;
}

/**
 * One platform Level Test per seeded level for English and Mathematics (R2-1: a level without a test can't be
 * finished). `ageLevelMap` is "ageYear-ageMonth" → AssessmentAge id; ages outside Foundation–Year 10 are skipped.
 */
export function levelTestRows(ageLevelMap: Readonly<Record<string, string>>): Prisma.AgePromotionTestCreateManyInput[] {
  return SKILL_SUBJECTS.flatMap((subject) =>
    YEAR_LEVELS.flatMap((year) => {
      const assessmentAgeId = ageLevelMap[`${ageForYear(year)}-1`];
      if (!assessmentAgeId) return [];
      const t = levelTest(subject, year);
      return [{
        assessmentAgeId, subject, title: t.title,
        description: `${t.code}. ${t.questions.length} questions, two from each step of the level. ${t.instructions}`,
        questions: t.questions as unknown as Prisma.InputJsonValue,
        totalMarks: t.totalMarks, passingScore: 70, excellenceScore: 90, timeLimit: t.timeLimit, isAutoGraded: true, isActive: true,
      }];
    }),
  );
}
