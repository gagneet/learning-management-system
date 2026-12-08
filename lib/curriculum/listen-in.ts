// @featuretrace:skill-map — Listen-in Checks: short lists a student reads or answers aloud while the tutor taps right or wrong.
// Layer: domain
// Data flow: LISTEN_IN_CHECKS → tutor check page → scoreListenIn → SkillCheckResult (global content, centre-scoped results)
// Related: lib/curriculum/check-results.ts
//          app/dashboard/tutor/students/[studentId]/checks/ListenInForm.tsx
// Tests: tests/api/skill-checks.test.ts
//
// The lists were written for AetherLearn. They are not normed: a score shows which step to teach, not a reading age.
import type { SkillSubject } from "./terms";

export interface ListenInCheck {
  code: string;
  subject: SkillSubject;
  year: number;
  /** The Skill Map step this check looks at. */
  stepCode: string;
  title: string;
  /** What the tutor says and what counts as right. */
  instructions: string;
  prompts: string[];
}

/** Under this share right, the step is a gap to teach. */
export const LISTEN_IN_SECURE = 0.8;

export const LISTEN_IN_CHECKS: ListenInCheck[] = [
  {
    code: "LI-EN-F-LETTERS", subject: "ENGLISH", year: 0, stepCode: "EN-PHON-FA", title: "Letter names",
    instructions: "Point to each letter and ask: \"What is this letter called?\" Right means the name, said within about three seconds, without help.",
    prompts: ["s", "a", "t", "p", "i", "n", "m", "d", "g", "o", "c", "k", "e", "u", "r", "h", "b", "f", "l", "j", "v", "w", "x", "y", "z", "q"],
  },
  {
    code: "LI-EN-F-SOUNDS", subject: "ENGLISH", year: 0, stepCode: "EN-PHON-FA", title: "Letter sounds",
    instructions: "Point to each letter and ask: \"What sound does this letter make?\" Right means the most common sound, not the letter's name.",
    prompts: ["m", "s", "a", "t", "p", "i", "n", "d", "o", "g", "c", "e", "h", "u", "r", "b", "f", "l", "k", "j"],
  },
  {
    code: "LI-EN-F-BLEND", subject: "ENGLISH", year: 0, stepCode: "EN-PHON-FB", title: "Blending three sounds",
    instructions: "Show each word and ask the student to read it. Sounding out and then saying the whole word is right; sounds alone are not.",
    prompts: ["sat", "pin", "mop", "bed", "cup", "dig", "hat", "log", "net", "sun", "fox", "jam", "web", "zip", "rug"],
  },
  {
    code: "LI-EN-1-DIGRAPHS", subject: "ENGLISH", year: 1, stepCode: "EN-PHON-1A", title: "Blends and two-letter sounds",
    instructions: "Show each word and ask the student to read it. Right means the whole word, read without help.",
    prompts: ["ship", "chop", "thin", "stop", "frog", "clap", "swim", "much", "bath", "crab", "flag", "spot", "wish", "drum", "then"],
  },
  {
    code: "LI-EN-1-WORDS", subject: "ENGLISH", year: 1, stepCode: "EN-SPELL-1A", title: "Words we see all the time",
    instructions: "Show each word for about three seconds. Right means read straight away, without sounding out.",
    prompts: ["the", "was", "said", "they", "you", "come", "some", "have", "what", "were", "there", "one", "because", "want", "who", "when", "your", "here", "little", "people"],
  },
  {
    code: "LI-EN-2-VOWELS", subject: "ENGLISH", year: 2, stepCode: "EN-PHON-2A", title: "Vowel teams and silent letters",
    instructions: "Show each word and ask the student to read it. Right means the whole word, read without help.",
    prompts: ["rain", "boat", "seed", "night", "moon", "cloud", "knee", "write", "play", "coin", "bread", "snow", "lamb", "true", "house"],
  },
  {
    code: "LI-MA-F-NUMERALS", subject: "MATHEMATICS", year: 0, stepCode: "MA-PV-FA", title: "Reading numerals to 20",
    instructions: "Point to each numeral and ask: \"What number is this?\" Right means the name, said within about three seconds.",
    prompts: ["3", "7", "0", "5", "9", "2", "10", "6", "12", "8", "15", "11", "20", "14", "17", "13", "19", "16", "18", "4"],
  },
  {
    code: "LI-MA-1-NUMERALS", subject: "MATHEMATICS", year: 1, stepCode: "MA-PV-1A", title: "Reading numbers to 120",
    instructions: "Point to each number and ask the student to read it aloud. Listen for teen and -ty mix-ups (15 and 50).",
    prompts: ["24", "17", "70", "36", "50", "15", "89", "43", "100", "61", "19", "90", "108", "72", "113", "58", "120", "14", "40", "96"],
  },
  {
    code: "LI-MA-2-FACTS", subject: "MATHEMATICS", year: 2, stepCode: "MA-ADD-2A", title: "Addition facts to 20, said aloud",
    instructions: "Read each fact aloud. Right means the answer within about three seconds, without counting on fingers.",
    prompts: ["6 + 4", "7 + 3", "5 + 5", "8 + 2", "9 + 6", "7 + 7", "8 + 5", "6 + 7", "9 + 9", "4 + 8", "3 + 9", "8 + 8", "7 + 6", "9 + 4", "6 + 6"],
  },
];

export function listenInCheck(code: string): ListenInCheck | undefined {
  return LISTEN_IN_CHECKS.find((c) => c.code === code);
}

export interface ListenInResult {
  score: number;
  total: number;
  percent: number;
  /** The check's step when the score is under LISTEN_IN_SECURE; otherwise none. */
  gaps: string[];
  steps: { stepCode: string; correct: number; total: number }[];
}

/** Marks a Listen-in Check from the tutor's taps, in prompt order. A missing tap is wrong; extra taps are ignored. */
export function scoreListenIn(check: ListenInCheck, marks: readonly unknown[]): ListenInResult {
  const total = check.prompts.length;
  const score = check.prompts.filter((_, i) => marks[i] === true).length;
  const share = total === 0 ? 0 : score / total;
  return {
    score, total,
    percent: Math.round(share * 100),
    gaps: share < LISTEN_IN_SECURE ? [check.stepCode] : [],
    steps: [{ stepCode: check.stepCode, correct: score, total }],
  };
}
