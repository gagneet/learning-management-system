// @featuretrace:lesson-plans — The paper lesson pack's worksheet (LP-4): three tiers from the plan's practice and the step's questions.
// Layer: domain
// Data flow: LessonPlan (resolved for the centre) + StepDef.items(variant) (Maths) or StepDef.practice (English) → packWorksheet → LessonPackView; practiceSheetItems → Practice Sheet (global)
// Related: lib/curriculum/lesson-plan.ts
//          lib/curriculum/skill-map.ts
//          components/curriculum/LessonPackView.tsx
// Tests: tests/api/paper-pack.test.ts
import type { LessonPlan, PracticeItem } from "./lesson-plan";
import { questionKey, type Item, type StepDef } from "./skill-map";
import { TERMS } from "./terms";

export const PACK_MIN = 10;
export const PACK_MAX = 15;
/** Per tier from the plan; the rest of the sheet (up to PACK_MAX) is Stretch. */
const GETTING_THERE = 4;
const ON_TRACK = 7;
/** How many more variants of the step's questions to try when filling Stretch. */
const MORE_VARIANTS = 3;

export interface PackQuestion {
  prompt: string;
  options?: string[];
  /** The key, for the answer copy only. */
  answer: string;
}

export interface PackTier {
  title: string;
  questions: PackQuestion[];
}

const fromPlan = (items: PracticeItem[] | undefined): PackQuestion[] => (items ?? []).map(({ prompt, answer }) => ({ prompt, answer }));

/**
 * The worksheet: Getting there = the plan's guided items, On track = its independent items, Stretch = its fast-finisher items
 * then the step's own questions: Maths, for `variant` and the next few (new numbers for each variant); English, its
 * practice bank only, never the Quick Check (LP-14). No question appears twice on one sheet; a short bank gives a shorter
 * sheet. Up to PACK_MAX questions in all.
 */
export function packWorksheet(plan: LessonPlan, step: StepDef, variant: number): PackTier[] {
  const seen = new Set<string>();
  const fresh = (q: PackQuestion): boolean => {
    const k = questionKey(q.prompt, q.options);
    return !seen.has(k) && Boolean(seen.add(k));
  };
  const gettingThere = fromPlan(plan.guided.items).filter(fresh).slice(0, GETTING_THERE);
  const onTrack = fromPlan(plan.independent.items).filter(fresh).slice(0, ON_TRACK);
  const room = PACK_MAX - gettingThere.length - onTrack.length;
  const items = step.subject === "ENGLISH" ? (step.practice ?? []) : Array.from({ length: MORE_VARIANTS + 1 }, (_, i) => step.items(variant + i)).flat();
  const stepQuestions = items.map((it): PackQuestion => ({ prompt: it.question, options: it.options, answer: it.options ? it.options[it.answer] : String(it.answer) }));
  const stretch = [...fromPlan(plan.fastFinisher?.items), ...stepQuestions].filter(fresh).slice(0, room);
  return [
    { title: TERMS.packTier.gettingThere, questions: gettingThere },
    { title: TERMS.packTier.onTrack, questions: onTrack },
    { title: TERMS.packTier.stretch, questions: stretch },
  ];
}

/** A Practice Sheet: three sets of a Maths step's questions (different numbers each), or an English step's practice bank (never its Quick Check). */
export function practiceSheetItems(step: StepDef): Item[] {
  return step.subject === "ENGLISH" ? (step.practice ?? []) : [4, 5, 6].flatMap((v) => step.items(v));
}
