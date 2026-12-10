// @featuretrace:lesson-plans — Every platform lesson plan, keyed by Skill Map step code.
// Layer: domain
// Data flow: plans/<subject>-<year>.ts → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/lesson-plan.ts
//          prisma/seed-curriculum.ts
// Tests: tests/api/lesson-plan.test.ts
//
// To add a year: write lib/curriculum/plans/<english|maths>-<year>.ts exporting a Record<stepCode, LessonPlan>
// and spread it in here. tests/api/lesson-plan.test.ts checks every plan names a real step and parses.
import type { LessonPlan } from "../lesson-plan";

export const PLATFORM_PLANS: Readonly<Record<string, LessonPlan>> = {};
