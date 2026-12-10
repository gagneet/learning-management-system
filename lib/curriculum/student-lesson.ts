// @featuretrace:lesson-plans — The online lesson for the student (LP-3): Learn → See it → Try one → Quick Check, shaped by age tier.
// Layer: domain
// Data flow: studentView(plan) → lessonScreens / screenText (client screens, Read to me); plan's Try one item → checkTry on the server (global)
// Related: lib/curriculum/lesson-plan.ts
//          lib/curriculum/student-lesson-db.ts
//          app/api/v1/student-lessons/[lessonId]/route.ts
//          app/dashboard/student/lessons/[lessonId]/StudentLessonClient.tsx
// Tests: tests/api/student-lesson.test.ts
import type { StudentTier } from "@/lib/student-band";
import type { LessonPlan, PracticeItem, StudentLessonPlan } from "./lesson-plan";

export type LessonScreen =
  /** `objective`/`explain` say which text the screen shows; `words` are the new words on it. */
  | { part: "learn"; objective: boolean; explain: boolean; words?: { word: string; meaning: string }[] }
  /** Worked examples by index into teach.workedExamples. */
  | { part: "see"; examples: number[] }
  | { part: "try" }
  | { part: "check" };

const hasTry = (plan: Pick<StudentLessonPlan, "guided" | "independent">): boolean => Boolean(plan.guided.items?.length || plan.independent.items?.length);

/**
 * The lesson's screens in order. 5–8 (tier1): one idea per screen (objective, explanation, each new word, each example).
 * 9–13: Learn on one screen, one example per screen. 14+: Learn on one screen, all examples on one.
 */
export function lessonScreens(plan: StudentLessonPlan, tier: StudentTier): LessonScreen[] {
  const n = plan.teach.workedExamples.length;
  const learn: LessonScreen[] =
    tier === "tier1"
      ? [
          { part: "learn", objective: true, explain: false },
          { part: "learn", objective: false, explain: true },
          ...plan.vocabulary.map((w): LessonScreen => ({ part: "learn", objective: false, explain: false, words: [w] })),
        ]
      : [{ part: "learn", objective: true, explain: true, words: plan.vocabulary }];
  const see: LessonScreen[] =
    tier === "tier3" ? [{ part: "see", examples: [...Array(n).keys()] }] : [...Array(n).keys()].map((i): LessonScreen => ({ part: "see", examples: [i] }));
  return [...learn, ...see, ...(hasTry(plan) ? [{ part: "try" } as const] : []), { part: "check" }];
}

/** The words on a screen, for Read to me. Answers only if the plan given has them (revealed). */
export function screenText(plan: StudentLessonPlan, screen: LessonScreen): string {
  switch (screen.part) {
    case "learn":
      return [
        screen.objective ? plan.objective : null,
        screen.objective && !screen.explain ? plan.successCriteria.join(" ") : null,
        screen.explain ? plan.teach.explain : null,
        ...(screen.words ?? []).map((w) => `${w.word}: ${w.meaning}.`),
      ]
        .filter(Boolean)
        .join(" ");
    case "see":
      return screen.examples
        .map((i) => plan.teach.workedExamples[i])
        .map((w) => [w.problem, ...w.steps, w.answer ? `The answer is ${w.answer}.` : null].filter(Boolean).join(" "))
        .join(" ");
    case "try": {
      const item = plan.guided.items?.[0] ?? plan.independent.items?.[0];
      return item ? `Try one. ${item.prompt}` : "";
    }
    case "check":
      return "Now try the Quick Check.";
  }
}

/** The one question of Try one: the first guided item, else the first independent one. Server side only (it has the answer). */
export function tryItem(plan: Pick<LessonPlan, "guided" | "independent">): PracticeItem | null {
  return plan.guided.items?.[0] ?? plan.independent.items?.[0] ?? null;
}

const norm = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();

/** Plan answers are written for a tutor; a computer judges only a short one: a number, a word or a short sentence. */
function judgeable(key: string): string | null {
  const core = key.replace(/\s*\(.*\)\s*$/, "").trim();
  if (core.length > 60 || /[:;,]/.test(core) || /^any\b/i.test(core) || norm(core) === "") return null;
  return norm(core);
}

export interface TryResult {
  /** null: the computer can't judge it, so the answer is shown to compare against. */
  correct: boolean | null;
  /** Show the hint (look back at the worked example). */
  hint: boolean;
  /** The answer, once earned: right, compared, or after the second wrong try. */
  shown: string | null;
}

/** Same flow as the exercise player's help (R2-8 / CUR-8): first wrong try gets a hint, the second shows the answer. */
export function checkTry(key: string, given: string, wrongSoFar: number): TryResult {
  const want = judgeable(key);
  if (want === null) return { correct: null, hint: false, shown: key };
  if (norm(given) === want) return { correct: true, hint: false, shown: key };
  return wrongSoFar + 1 >= 2 ? { correct: false, hint: false, shown: key } : { correct: false, hint: true, shown: null };
}
