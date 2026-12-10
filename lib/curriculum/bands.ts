// @featuretrace:skill-map — CUR-12: Science, Reading, Writing and STEM steps, one per band lesson, with their v9.0 codes.
// Layer: domain
// Data flow: BAND_MAP (topic + codes per band lesson) → BAND_STEPS / bandStepFor → seed (SkillStep, AgeAssessmentLesson.skillStepId), platformPlanErrors (global)
// Related: prisma/seed-level-exercises.ts
//          prisma/seed-curriculum.ts
//          lib/curriculum/ac9.ts
//          lib/curriculum/lesson-plan.ts
// Tests: tests/api/skill-map-bands.test.ts
import { codeSpan, isKnownCode } from "./ac9";
import type { StrandDef, TopicDef } from "./skill-map";
import { stepCode, type BandSubject } from "./terms";

/**
 * These subjects are taught in bands of school years: the same lessons at every level of a band
 * (prisma/seed-level-exercises.ts holds their titles, objectives and questions). One step per band lesson, aligned to
 * the band; its code carries the band's first year.
 */
export const BAND_SUBJECTS: BandSubject[] = ["SCIENCE", "READING", "WRITING", "STEM"];

export interface Band {
  from: number;
  to: number;
}

/** Foundation–Year 2, Years 3–5, Years 6–8, Years 9–10. */
export const BANDS: readonly Band[] = [{ from: 0, to: 2 }, { from: 3, to: 5 }, { from: 6, to: 8 }, { from: 9, to: 10 }];

export const bandFor = (year: number): Band | null => BANDS.find((b) => year >= b.from && year <= b.to) ?? null;

/** Minutes of a seeded band lesson (any band); a band step's lesson plan must fit in it. */
export const BAND_LESSON_MINUTES = 45;

/** One band lesson in teaching order: its topic and the v9.0 codes it works towards. */
type Lesson = [topic: string, codes: string[]];

interface BandSubjectMap {
  strands: StrandDef[];
  topics: TopicDef[];
  /** Lessons per band, in BANDS order; position is the lesson number. Must match prisma/seed-level-exercises.ts. */
  lessons: [Lesson[], Lesson[], Lesson[], Lesson[]];
}

const ENGLISH_STRANDS: StrandDef[] = [
  { code: "LANG", title: "Language" },
  { code: "LIT", title: "Literature" },
  { code: "LCY", title: "Literacy" },
];

export const BAND_MAP: Record<BandSubject, BandSubjectMap> = {
  // Topics are ACARA's Science sub-strands; titles equal the seeded lessons' strand names.
  SCIENCE: {
    strands: [
      { code: "SU", title: "Science understanding" },
      { code: "SI", title: "Science inquiry" },
    ],
    topics: [
      { code: "BIO", strand: "SU", title: "Biological sciences" },
      { code: "CHEM", strand: "SU", title: "Chemical sciences" },
      { code: "EARTH", strand: "SU", title: "Earth and space sciences" },
      { code: "PHYS", strand: "SU", title: "Physical sciences" },
      { code: "INQ", strand: "SI", title: "Science inquiry" },
    ],
    lessons: [
      [
        ["BIO", ["AC9SFU01", "AC9S1U01"]], // Living things and their needs
        ["CHEM", ["AC9SFU03", "AC9S2U03"]], // Everyday materials
        ["PHYS", ["AC9SFU02", "AC9S1U03"]], // Pushes and pulls
        ["EARTH", ["AC9S1U02", "AC9S2U01"]], // The sky and the seasons
        ["PHYS", ["AC9S2U02"]], // Light and sound (v9.0 has no F–2 light description)
        ["INQ", ["AC9SFI02", "AC9S1I02", "AC9S1I04"]], // Observing and asking questions
      ],
      [
        ["BIO", ["AC9S3U01"]], // Life cycles
        ["CHEM", ["AC9S3U04", "AC9S5U04"]], // Solids, liquids and gases
        ["EARTH", ["AC9S6U02"]], // Day, night and Earth's rotation (Year 6 in v9.0)
        ["PHYS", ["AC9S4U03"]], // Forces, friction and magnets
        ["BIO", ["AC9S4U01", "AC9S5U01"]], // Food chains and adaptations
        ["INQ", ["AC9S4I02", "AC9S5I02", "AC9S5I03"]], // Fair tests
      ],
      [
        ["BIO", ["AC9S8U01", "AC9S7U01"]], // Cells and classification
        ["CHEM", ["AC9S6U04", "AC9S7U06"]], // Mixtures and changes
        ["PHYS", ["AC9S6U03", "AC9S8U05"]], // Electrical circuits and energy
        ["EARTH", ["AC9S6U02", "AC9S7U03"]], // Earth, Sun and Moon
        ["PHYS", ["AC9S7U04"]], // Forces and motion
        ["EARTH", ["AC9S8U04"]], // Rocks and the water cycle
      ],
      [
        ["BIO", ["AC9S9U01"]], // Body systems working together
        ["BIO", ["AC9S10U01"]], // Inheritance and DNA
        ["CHEM", ["AC9S9U06", "AC9S10U06"]], // Atoms and the periodic table
        ["CHEM", ["AC9S9U07", "AC9S10U07"]], // Chemical reactions and their rates
        ["PHYS", ["AC9S10U05", "AC9S9U05"]], // Motion, forces and energy
        ["EARTH", ["AC9S9U03", "AC9S10U03"]], // Earth's systems and the universe
      ],
    ],
  },
  // A focused English program: steps cite AC9 English codes.
  READING: {
    strands: ENGLISH_STRANDS,
    topics: [
      { code: "WORD", strand: "LCY", title: "Word knowledge" },
      { code: "FLU", strand: "LCY", title: "Fluency" },
      { code: "COMP", strand: "LCY", title: "Comprehension" },
      { code: "ANA", strand: "LCY", title: "Analysing texts" },
      { code: "VOCAB", strand: "LANG", title: "Vocabulary" },
      { code: "LITR", strand: "LIT", title: "Literature" },
    ],
    lessons: [
      [
        ["WORD", ["AC9EFLY11", "AC9EFLY10", "AC9E1LY11"]], // Letter sounds and blending
        ["WORD", ["AC9E1LY11", "AC9E1LY15", "AC9E2LY10"]], // Digraphs and word families
        ["FLU", ["AC9E1LY14", "AC9E2LY04"]], // Sight words and reading smoothly
        ["COMP", ["AC9E1LY05"]], // Who, what, where: finding facts
        ["COMP", ["AC9EFLY05", "AC9E2LY05"]], // Predicting and working things out
        ["LITR", ["AC9E1LE03", "AC9E2LE03"]], // Story parts: characters and setting
      ],
      [
        ["WORD", ["AC9E3LY10", "AC9E4LY09"]], // Prefixes, suffixes and syllables
        ["FLU", ["AC9E3LY04", "AC9E4LY04"]], // Reading fluently with expression
        ["VOCAB", ["AC9E4LA11", "AC9E5LA08"]], // Vocabulary in context
        ["COMP", ["AC9E4LY05"]], // Main idea and supporting details
        ["COMP", ["AC9E3LY05", "AC9E5LY05"]], // Inference: reading between the lines
        ["ANA", ["AC9E4LA02", "AC9E4LA05"]], // Fact, opinion and text features
      ],
      [
        ["WORD", ["AC9E6LY09", "AC9E7LY08"]], // Word roots and origins
        ["COMP", ["AC9E6LY04", "AC9E7LY05"]], // Skimming, scanning and summarising
        ["VOCAB", ["AC9E6LA08", "AC9E7LE06"]], // Figurative language and connotation
        ["COMP", ["AC9E8LY05"]], // Inference with evidence
        ["ANA", ["AC9E6LY03", "AC9E7LY03"]], // Author's purpose and point of view
        ["ANA", ["AC9E6LA02", "AC9E8LY03"]], // Reliable sources and bias
      ],
      [
        ["COMP", ["AC9E9LY05", "AC9E10LY05"]], // Reading closely for implied meaning
        ["ANA", ["AC9E9LY03", "AC9E10LY03"]], // Evaluating arguments and evidence
        ["ANA", ["AC9E9LY01", "AC9E10LE01"]], // Perspective, context and representation
        ["LITR", ["AC9E9LE04", "AC9E9LA08"]], // Analysing an author's style
        ["ANA", ["AC9E10LE06", "AC9E10LY04"]], // Reading across texts
        ["ANA", ["AC9E10LY01", "AC9E9LA07"]], // Reading media and persuasive texts
      ],
    ],
  },
  // A focused English program: steps cite AC9 English codes.
  WRITING: {
    strands: ENGLISH_STRANDS,
    topics: [
      { code: "SENT", strand: "LANG", title: "Sentences and grammar" },
      { code: "PUNC", strand: "LANG", title: "Punctuation" },
      { code: "SPELL", strand: "LCY", title: "Spelling" },
      { code: "TEXT", strand: "LCY", title: "Text types" },
      { code: "IMAG", strand: "LIT", title: "Imaginative writing" },
      { code: "EDIT", strand: "LCY", title: "Editing" },
    ],
    lessons: [
      [
        ["SENT", ["AC9EFLA05", "AC9EFLA09"]], // Capital letters and sentences
        ["PUNC", ["AC9E1LA10"]], // Full stops and question marks
        ["SENT", ["AC9E1LA07", "AC9E2LA07"]], // Naming, doing and describing words
        ["SPELL", ["AC9E1LY13", "AC9E1LY14"]], // Spelling common words
        ["TEXT", ["AC9E1LY06", "AC9E2LY06"]], // Writing a recount
        ["SENT", ["AC9E2LA06"]], // Joining ideas with and, but, so, because
      ],
      [
        ["TEXT", ["AC9E3LA04", "AC9E4LY06"]], // Paragraphs and topic sentences
        ["IMAG", ["AC9E3LE05", "AC9E4LE05"]], // Narrative structure
        ["TEXT", ["AC9E3LY06", "AC9E5LA02"]], // Persuasive writing
        ["PUNC", ["AC9E4LA12", "AC9E3LA11", "AC9E5LA09"]], // Speech marks, commas and apostrophes
        ["SENT", ["AC9E3LA08", "AC9E4LA09"]], // Verb tense and agreement
        ["EDIT", ["AC9E4LY06", "AC9E5LY06"]], // Editing and proofreading
      ],
      [
        ["SENT", ["AC9E6LA05", "AC9E7LA05"]], // Complex sentences and clauses
        ["TEXT", ["AC9E7LY06", "AC9E6LA03"]], // Persuasive essays
        ["TEXT", ["AC9E6LY06", "AC9E7LA03"]], // Informative and explanatory texts
        ["PUNC", ["AC9E7LA09", "AC9E8LA09"]], // Semicolons, colons and apostrophes
        ["IMAG", ["AC9E7LE07", "AC9E6LA06"]], // Narrative craft: show, don't tell
        ["EDIT", ["AC9E7LA04", "AC9E8LA04", "AC9E8LY06"]], // Editing for cohesion and style
      ],
      [
        ["TEXT", ["AC9E9LY06", "AC9E9LE02"]], // Analytical essay
        ["TEXT", ["AC9E10LY06", "AC9E9LA02"]], // Persuasive writing for a real audience
        ["IMAG", ["AC9E10LE08", "AC9E9LE06"]], // Narrative with a sustained voice
        ["TEXT", ["AC9E9LY06", "AC9E10LA04"]], // Feature article
        ["TEXT", ["AC9E10LY06", "AC9E10LE06"]], // Comparing two texts
        ["EDIT", ["AC9E9LA09", "AC9E10LY06"]], // Editing and referencing
      ],
    ],
  },
  // Integrated projects: each cites the Science, Mathematics and Technologies codes it uses.
  STEM: {
    strands: [{ code: "PROJ", title: "STEM projects" }],
    topics: [
      { code: "ENG", strand: "PROJ", title: "Design and engineering" },
      { code: "INV", strand: "PROJ", title: "Investigating with data" },
      { code: "DIGI", strand: "PROJ", title: "Digital solutions" },
    ],
    lessons: [
      [
        ["ENG", ["AC9TDE2P02", "AC9M1M02"]], // Cup tower challenge
        ["ENG", ["AC9TDE2P03", "AC9SFI01", "AC9MFN03"]], // Foil boats: sink or float
        ["INV", ["AC9S1U01", "AC9M1M02", "AC9M1ST02"]], // Grow a bean and measure it
        ["INV", ["AC9SFU02", "AC9S1I05", "AC9M2M01"]], // Ramps and rolling cars
        ["INV", ["AC9S2U01", "AC9M1M02"]], // Shadow tracker
      ],
      [
        ["ENG", ["AC9TDE4K02", "AC9TDE4P04", "AC9M4ST03"]], // Paper bridge challenge
        ["ENG", ["AC9TDE4P01", "AC9S5I02"]], // Design a water filter
        ["INV", ["AC9S3U03", "AC9M3ST02", "AC9TDE4P03"]], // Keep the ice cube frozen
        ["ENG", ["AC9S4U03", "AC9TDE4K02", "AC9M4M01"]], // Balloon-powered car
        ["INV", ["AC9S4U03", "AC9M4M03"]], // Marble run
      ],
      [
        ["ENG", ["AC9TDE8K03", "AC9TDE6P03", "AC9M7M06"]], // Truss bridge: strength for its mass
        ["ENG", ["AC9S8U05", "AC9TDE8P02", "AC9M8M05"]], // Solar oven
        ["INV", ["AC9S7U04", "AC9S7I02", "AC9M7ST01"]], // Parachute drop
        ["DIGI", ["AC9TDI6P02", "AC9TDI8P04", "AC9TDI8P05"]], // Smart garden sensor
        ["ENG", ["AC9S7U06", "AC9TDE8P04"]], // Water filter
      ],
      [
        ["ENG", ["AC9TDE10K03", "AC9M9ST04"]], // Bridge under load
        ["DIGI", ["AC9TDI10P01", "AC9TDI10P02", "AC9M9ST05"]], // Data logger for the local environment
        ["ENG", ["AC9S9U04", "AC9S9U05", "AC9TDE10P02"]], // Solar oven
        ["INV", ["AC9M10A04", "AC9M9A05"]], // Modelling the spread of an idea
        ["DIGI", ["AC9TDI10P04", "AC9TDI10P07"]], // App prototype for a community problem
      ],
    ],
  },
};

export interface BandStepDef {
  subject: BandSubject;
  topic: string;
  band: Band;
  /** The band's first year: the year part of the step code and SkillStep.yearLevel. */
  year: number;
  letter: string;
  /** 1-based position in the band: the lesson number at every level of the band. */
  lesson: number;
  codes: string[];
}

export const BAND_STEPS: BandStepDef[] = BAND_SUBJECTS.flatMap((subject) =>
  BAND_MAP[subject].lessons.flatMap((lessons, b) =>
    lessons.map(([topic, codes], i): BandStepDef => {
      // A topic used again in the same band gets the next letter: SC-PHYS-FA, SC-PHYS-FB.
      const letter = String.fromCharCode(65 + lessons.slice(0, i).filter(([t]) => t === topic).length);
      return { subject, topic, band: BANDS[b], year: BANDS[b].from, letter, lesson: i + 1, codes };
    }),
  ),
);

export const bandStepCode = (s: Pick<BandStepDef, "subject" | "topic" | "year" | "letter">): string => stepCode(s.subject, s.topic, s.year, s.letter);

/** The step taught by lesson `lessonIndex` (0-based) of a subject at a school year; undefined outside the bands. */
export function bandStepFor(subject: BandSubject, year: number, lessonIndex: number): BandStepDef | undefined {
  const band = bandFor(year);
  return band ? BAND_STEPS.find((s) => s.subject === subject && s.band === band && s.lesson === lessonIndex + 1) : undefined;
}

const PREFIXES: Record<BandSubject, string[]> = {
  SCIENCE: ["AC9S"],
  READING: ["AC9E"],
  WRITING: ["AC9E"],
  STEM: ["AC9S", "AC9M", "AC9TD"],
};

/**
 * Why a code can't be cited by a band step, or null when it can: it must be a known v9.0 code of the subject's
 * learning areas, and cover a year of the band or the year either side (some content sits just outside a band).
 */
export function bandCodeProblem(step: Pick<BandStepDef, "subject" | "band">, code: string): string | null {
  if (!isKnownCode(code)) return `${code} is not an Australian Curriculum v9.0 code in the Skill Map's data`;
  if (!PREFIXES[step.subject].some((p) => code.startsWith(p))) return `${code} is not a code for ${step.subject}`;
  const span = codeSpan(code);
  if (!span || span.to < step.band.from - 1 || span.from > step.band.to + 1) return `${code} is outside the band's years`;
  return null;
}
