// @featuretrace:skill-map — AetherLearn's own names for curriculum things: one place to rename them.
// Layer: config
// Data flow: TERMS / code builders → skill map data, seed, tutor Skill Map page (global)
// Related: lib/curriculum/skill-map.ts
//          docs/curriculum/nomenclature.md
// Tests: tests/api/skill-map.test.ts

/**
 * The words the product uses. Screens and seeds read them from here, so a rename is one edit.
 * "Year" is only ever the Australian school year a step is aligned to; it is never a student's level.
 */
export const TERMS = {
  /** The whole tree of what can be learned in a subject. */
  map: "Skill Map",
  /** Top of the tree; matches the Australian Curriculum strand names. */
  strand: "Strand",
  /** A run of related skills that climbs across years (for example Fractions). */
  topic: "Topic",
  /** One rung of a topic: a single teachable skill, aligned to one school year. */
  step: "Step",
  /** All the steps of one topic in order, lowest year first. */
  ladder: "Ladder",
  /** Where a student is working in a subject (the existing level scale, for example 8.01). */
  level: "Level",
  /** The school year a step or level lines up with. */
  alignedYear: "Aligned year",
  /** The short on-screen practice that belongs to a step. */
  quickCheck: "Quick Check",
  /** The short mixed paper that finds where a new student should start. Two forms so it can be repeated. */
  startingPoint: "Starting Point Check",
  /** The test at the end of a level. */
  levelTest: "Level Test",
  /** A printed sheet for a step. */
  practiceSheet: "Practice Sheet",
  /** A check the tutor scores while the student answers aloud. */
  listenIn: "Listen-in Check",
  /** The worked answer a tutor can open for any question. */
  workedSolution: "Worked solution",
  /** What the tutor teaches a step's lesson from: objective, worked examples, practice, timings. */
  lessonPlan: "Lesson plan",
  /** The printed pack for a lesson (LP-4): the tutor's plan, a worksheet in three tiers and its answer key. */
  lessonPack: "Lesson pack",
  /** The worksheet's three tiers, easiest first. */
  packTier: { gettingThere: "Getting there", onTrack: "On track", stretch: "Stretch" },

  /** The student's online lesson (LP-3), in order: the explanation, the worked examples, one guided question. */
  learn: "Learn",
  seeIt: "See it",
  tryOne: "Try one",
} as const;

export type SkillSubject = "MATHEMATICS" | "ENGLISH";
/** Subjects taught in bands of years (CUR-12): their steps are aligned to a band, not a single year. */
export type BandSubject = "SCIENCE" | "READING" | "WRITING" | "STEM";
export type MapSubject = SkillSubject | BandSubject;

const SUBJECT_PREFIX: Record<MapSubject, string> = { MATHEMATICS: "MA", ENGLISH: "EN", SCIENCE: "SC", READING: "RD", WRITING: "WR", STEM: "ST" };

/** School years covered: 0 = Foundation, 1–10 = Years 1–10. */
export const YEAR_LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

/** "Foundation" or "Year 4". */
export function yearLabel(year: number): string {
  return year === 0 ? "Foundation" : `Year ${year}`;
}

/** "F" or "4": the year part of a code. */
export function yearTag(year: number): string {
  return year === 0 ? "F" : String(year);
}

/** The level scale is keyed by age: Foundation is age 5, Year 10 is age 15. */
export function yearForAge(ageYear: number): number {
  return ageYear - 5;
}
export function ageForYear(year: number): number {
  return year + 5;
}

/** Strand code, for example "MA-NUM". */
export function strandCode(subject: MapSubject, strand: string): string {
  return `${SUBJECT_PREFIX[subject]}-${strand}`;
}

/** Topic code, for example "MA-FRAC". */
export function topicCode(subject: MapSubject, topic: string): string {
  return `${SUBJECT_PREFIX[subject]}-${topic}`;
}

/** Step code, for example "MA-FRAC-4A": subject, topic, aligned year, then A, B… within that year. A band step (Science, Reading, Writing, STEM) carries its band's first year: "SC-BIO-3A". */
export function stepCode(subject: MapSubject, topic: string, year: number, letter: string): string {
  return `${SUBJECT_PREFIX[subject]}-${topic}-${yearTag(year)}${letter}`;
}

/** Paper code, for example "SPC-MA-4-A" (Starting Point Check) or "LT-EN-7" (Level Test). */
export function paperCode(kind: "SPC" | "LT", subject: SkillSubject, year: number, form?: "A" | "B"): string {
  return [kind, SUBJECT_PREFIX[subject], yearTag(year), form].filter(Boolean).join("-");
}
