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
import { ENGLISH_1_PLANS } from "./english-1";
import { ENGLISH_2_PLANS } from "./english-2";
import { ENGLISH_3_PLANS } from "./english-3";
import { ENGLISH_4_PLANS } from "./english-4";
import { ENGLISH_5_PLANS } from "./english-5";
import { ENGLISH_6_PLANS } from "./english-6";
import { MATHS_1_PLANS } from "./maths-1";
import { MATHS_2_PLANS } from "./maths-2";
import { MATHS_3_PLANS } from "./maths-3";
import { MATHS_4_PLANS } from "./maths-4";
import { MATHS_5_PLANS } from "./maths-5";
import { MATHS_6_PLANS } from "./maths-6";

export const PLATFORM_PLANS: Readonly<Record<string, LessonPlan>> = {
  ...ENGLISH_1_PLANS,
  ...MATHS_1_PLANS,
  ...ENGLISH_2_PLANS,
  ...MATHS_2_PLANS,
  ...ENGLISH_3_PLANS,
  ...MATHS_3_PLANS,
  ...ENGLISH_4_PLANS,
  ...MATHS_4_PLANS,
  ...ENGLISH_5_PLANS,
  ...MATHS_5_PLANS,
  ...ENGLISH_6_PLANS,
  ...MATHS_6_PLANS,
};
