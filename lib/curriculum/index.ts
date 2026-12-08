// @featuretrace:skill-map — The whole Skill Map in one place: every subject's strands, topics and steps.
// Layer: domain
// Data flow: maths.ts + english.ts → SKILL_MAP / ALL_STEPS → seed, papers, tutor Skill Map page (global)
// Related: lib/curriculum/maths.ts
//          lib/curriculum/english.ts
//          lib/curriculum/papers.ts
// Tests: tests/api/skill-map.test.ts
import { ENGLISH_STEPS, ENGLISH_STRANDS, ENGLISH_TOPICS } from "./english";
import { MATHS_STEPS, MATHS_STRANDS, MATHS_TOPICS } from "./maths";
import type { StepDef, StrandDef, TopicDef } from "./skill-map";
import type { SkillSubject } from "./terms";

export const SKILL_SUBJECTS: SkillSubject[] = ["MATHEMATICS", "ENGLISH"];

export const SKILL_MAP: Record<SkillSubject, { strands: StrandDef[]; topics: TopicDef[]; steps: StepDef[] }> = {
  MATHEMATICS: { strands: MATHS_STRANDS, topics: MATHS_TOPICS, steps: MATHS_STEPS },
  ENGLISH: { strands: ENGLISH_STRANDS, topics: ENGLISH_TOPICS, steps: ENGLISH_STEPS },
};

export const ALL_STEPS: StepDef[] = [...MATHS_STEPS, ...ENGLISH_STEPS];

export const isSkillSubject = (s: string): s is SkillSubject => s === "MATHEMATICS" || s === "ENGLISH";
