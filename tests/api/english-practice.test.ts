// @featuretrace:lesson-plans — LP-14: every English step has a practice bank apart from its Quick Check; packs and Practice Sheets use it.
// Layer: test
// Data flow: tests → ENGLISH_STEPS.practice · practiceProblems · packWorksheet · practiceSheetItems (global)
// Related: lib/curriculum/english.ts
//          lib/curriculum/english-practice.ts
//          lib/curriculum/paper-pack.ts
import { ALL_STEPS } from "@/lib/curriculum";
import { ENGLISH_STEPS, PRACTICE_MIN, practiceProblems } from "@/lib/curriculum/english";
import { PLATFORM_PLANS } from "@/lib/curriculum/plans";
import { codeOf, questionKey, stepExercise, type Item, type StepDef } from "@/lib/curriculum/skill-map";
import { packWorksheet, practiceSheetItems } from "@/lib/curriculum/paper-pack";
import type { LessonPlan } from "@/lib/curriculum/lesson-plan";
import { checkOneAnswer } from "@/lib/exercises";

/** The highest school year whose English steps have their practice bank written (F = 0). Raised by each band's PR. */
const WRITTEN_TO_YEAR = 2;

const quickCheck = (s: StepDef): Set<string> => new Set(s.items(0).map((i) => questionKey(i.question, i.options)));
const written = ENGLISH_STEPS.filter((s) => s.year <= WRITTEN_TO_YEAR);
const anyPlan = Object.values(PLATFORM_PLANS)[0];
/** A plan with no practice items of its own, so the whole sheet is the step's questions. */
const bare: LessonPlan = { ...anyPlan, guided: { ...anyPlan.guided, items: undefined }, independent: { ...anyPlan.independent, items: undefined }, fastFinisher: undefined };
const keys = (tiers: ReturnType<typeof packWorksheet>): string[] => tiers.flatMap((t) => t.questions.map((q) => questionKey(q.prompt, q.options)));

describe("English practice bank: content", () => {
  it.each(written.map((s) => [codeOf(s), s] as const))("%s: at least six questions, none from its Quick Check, no repeats", (_code, s) => {
    expect(practiceProblems(s)).toEqual([]);
    expect(s.practice!.length).toBeGreaterThanOrEqual(PRACTICE_MIN);
  });

  it.each(written.map((s) => [codeOf(s), s] as const))("%s: every question grades with checkOneAnswer (right is right, wrong is wrong)", (_code, s) => {
    const items = s.practice!;
    const exercise = { exerciseType: "MULTIPLE_CHOICE", questions: items.map(({ question, options }) => ({ question, options })), expectedAnswers: items.map((i, questionIndex) => ({ questionIndex, answer: i.answer })) };
    items.forEach((item, i) => {
      expect(item.options!.length, item.question).toBeGreaterThanOrEqual(3);
      expect(new Set(item.options).size, item.question).toBe(item.options!.length);
      expect(item.hint && item.explanation, item.question).toBeTruthy();
      expect(checkOneAnswer(exercise, i, { questionIndex: i, answer: item.answer }).correct, item.question).toBe(true);
      expect(checkOneAnswer(exercise, i, { questionIndex: i, answer: (item.answer + 1) % item.options!.length }).correct, item.question).toBe(false);
    });
  });

  it("the right option is not always in the same place", () => {
    const places = new Set(written.flatMap((s) => s.practice!.map((i) => i.answer)));
    expect(places.size).toBeGreaterThan(1);
  });

  it("practice stays out of the stored Quick Check exercise", () => {
    for (const s of written) {
      const stored = stepExercise(s).questions.map((q) => questionKey(q.question, q.options));
      for (const p of s.practice!) expect(stored).not.toContain(questionKey(p.question, p.options));
    }
  });

  const sample = written[0];
  const item = (question: string): Item => ({ question, options: ["a", "b", "c"], answer: 0, hint: "h", explanation: "e" });
  const own = Array.from({ length: PRACTICE_MIN }, (_, i) => item(`Practice question ${i + 1}?`));

  it("negative: a practice question that is in the Quick Check fails", () => {
    const qc = sample.items(0)[0];
    const leak = { ...sample, practice: [...own.slice(1), { ...qc, question: `  ${qc.question.toUpperCase()} `, options: [...qc.options!].reverse() }] };
    expect(practiceProblems(leak).join(" ")).toMatch(/Quick Check/);
  });

  it("negative: fewer than six fails, and so does a repeat inside the bank", () => {
    expect(practiceProblems({ ...sample, practice: own.slice(0, PRACTICE_MIN - 1) }).join(" ")).toMatch(/at least/);
    expect(practiceProblems({ ...sample, practice: [...own, own[0]] }).join(" ")).toMatch(/twice/);
    expect(practiceProblems({ ...sample, practice: undefined }).length).toBeGreaterThan(0);
  });

  it("positive: a sound bank passes, and a Quick Check stem with different options is a different question", () => {
    expect(practiceProblems({ ...sample, practice: own })).toEqual([]);
    const sameStem = { ...item(sample.items(0)[0].question), options: ["x", "y", "z"] };
    expect(practiceProblems({ ...sample, practice: [...own.slice(1), sameStem] })).toEqual([]);
  });
});

describe("English practice bank: pack and Practice Sheet", () => {
  it("no English pack (platform plan or none) holds a Quick Check question; Stretch's step questions come from practice", () => {
    for (const s of ENGLISH_STEPS) {
      const plan = PLATFORM_PLANS[codeOf(s)] ?? bare;
      for (const v of [1, 4, 9]) {
        const tiers = packWorksheet(plan, s, v);
        const qc = quickCheck(s);
        for (const p of keys(tiers)) expect(qc.has(p), `${codeOf(s)}: ${p}`).toBe(false);
        const own = new Set((s.practice ?? []).map((i) => questionKey(i.question, i.options)));
        const fromPlan = new Set([plan.guided, plan.independent, plan.fastFinisher].flatMap((a) => a?.items ?? []).map((i) => questionKey(i.prompt)));
        for (const p of keys(tiers.slice(2))) expect(own.has(p) || fromPlan.has(p), `${codeOf(s)}: ${p}`).toBe(true);
      }
    }
  });

  it("no English Practice Sheet holds a Quick Check question; it is the practice bank", () => {
    for (const s of ENGLISH_STEPS) {
      const sheet = practiceSheetItems(s);
      const qc = quickCheck(s);
      for (const q of sheet) expect(qc.has(questionKey(q.question, q.options)), codeOf(s)).toBe(false);
      expect(sheet).toEqual(s.practice ?? []);
    }
  });

  it("Maths unchanged: the Practice Sheet is variants 4–6, Stretch takes the step's variants after the plan", () => {
    const maths = ALL_STEPS.find((s) => codeOf(s) === "MA-PV-1A")!;
    expect(practiceSheetItems(maths)).toEqual([4, 5, 6].flatMap((v) => maths.items(v)));
    const stretch = packWorksheet(bare, maths, 4)[2].questions.map((q) => q.prompt);
    expect(stretch[0]).toBe(maths.items(4)[0].question);
    expect(maths.practice).toBeUndefined();
  });

  it("edge: a practice bank shorter than Stretch's room gives a shorter sheet, never a repeat", () => {
    const s = written[0];
    const short = { ...s, practice: s.practice!.slice(0, 2) };
    const stretch = packWorksheet(bare, short, 4)[2].questions;
    expect(stretch.map((q) => q.prompt)).toEqual(short.practice.map((i) => i.question));
    expect(packWorksheet(bare, short, 5)[2].questions).toHaveLength(2);
  });
});
