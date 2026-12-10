// @featuretrace:lesson-plans — LP-6: checks on platform lesson plan content. The general rules run on every plan in
// PLATFORM_PLANS, so a new year's plans (LP-7 to LP-11) are checked as soon as they are registered.
// Layer: test
// Data flow: tests → PLATFORM_PLANS (lib/curriculum/plans) · studentView · step Quick Checks (global)
import { ALL_STEPS } from "@/lib/curriculum";
import { platformPlanErrors, studentView, type LessonPlan } from "@/lib/curriculum/lesson-plan";
import { PLATFORM_PLANS } from "@/lib/curriculum/plans";
import { codeOf, stepsFor, type StepDef } from "@/lib/curriculum/skill-map";

const STEP = new Map(ALL_STEPS.map((s) => [codeOf(s), s]));
const PLANS = Object.entries(PLATFORM_PLANS).map(([code, plan]) => ({ code, plan, step: STEP.get(code) as StepDef }));

// ── Number sentences ───────────────────────────────────────────────────────────────────────────────
// A number sentence is "a op b … = c" (or "c = a op b …") with + − - × ÷; numbers may carry $ or a unit (35c, 4cm).
// Write fractions as 3/4 and times as 3:15: neither is read as a sentence. Unknowns are letters, never checked.
const NUM = String.raw`[−-]?\$?\d+(?:\.\d+)?(?:c|cm|mm|m|km|kg|g|mL|L|%)?`;
const OP = "[+−×÷-]";
const SIDE = String.raw`${NUM}(?:\s*${OP}\s*${NUM})*`;
// A full stop after the last number ends the sentence; a full stop then a digit is a decimal, so the match backs off.
const SENTENCE = new RegExp(String.raw`(?<![\w.$])(${SIDE})\s*=\s*(${SIDE})(?![\w]|\.\d)`, "g");
const TOKEN = new RegExp(`${NUM}|${OP}`, "g");

const value = (t: string): number => Number(t.replace(/^−/, "-").replace(/[^\d.-]/g, ""));
function evaluate(side: string): { value: number; numbers: number[]; hasOp: boolean } {
  const tokens = side.match(TOKEN) ?? [];
  const nums = tokens.filter((_, i) => i % 2 === 0).map(value);
  const ops = tokens.filter((_, i) => i % 2 === 1);
  // × and ÷ first, then + and − from left to right.
  const terms = [nums[0]];
  const addOps: string[] = [];
  ops.forEach((op, i) => {
    const n = nums[i + 1];
    if (op === "×") terms[terms.length - 1] *= n;
    else if (op === "÷") terms[terms.length - 1] /= n;
    else (addOps.push(op), terms.push(n));
  });
  const total = addOps.reduce((sum, op, i) => (op === "+" ? sum + terms[i + 1] : sum - terms[i + 1]), terms[0]);
  return { value: total, numbers: nums, hasOp: ops.length > 0 };
}

/** Every number sentence in a text, with whether it is true. */
function sentences(text: string): { text: string; ok: boolean; numbers: number[] }[] {
  return [...text.matchAll(SENTENCE)].flatMap((m) => {
    const [l, r] = [evaluate(m[1]), evaluate(m[2])];
    if (!l.hasOp && !r.hasOp) return [];
    return [{ text: m[0], ok: Math.abs(l.value - r.value) < 1e-9, numbers: [...l.numbers, ...r.numbers] }];
  });
}

/** Every string in a plan. */
const strings = (v: unknown): string[] =>
  typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];
const items = (p: LessonPlan) => [p.warmUp, p.guided, p.independent, p.fastFinisher].flatMap((a) => a?.items ?? []);
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

describe("the number-sentence check itself", () => {
  it("passes true sentences and catches a wrong one", () => {
    expect(sentences("13 (8 + 2 + 3 = 13)").map((s) => s.ok)).toEqual([true]);
    expect(sentences("6 + 9 = 15, 9 + 6 = 15, 15 − 6 = 9, 15 − 9 = 6").every((s) => s.ok)).toBe(true);
    expect(sentences("2 × 10 + 7 = 27 and 47 = 40 + 7").map((s) => s.ok)).toEqual([true, true]);
    expect(sentences("35c (20 + 10 + 5 = 35)").map((s) => s.ok)).toEqual([true]);
    expect(sentences("−3 + 5 = 2 and 2.5 × 4 = 10").map((s) => s.ok)).toEqual([true, true]);
    expect(sentences("7 + 5 = 13").map((s) => s.ok)).toEqual([false]);
    expect(sentences("10 − 3 = 6").map((s) => s.ok)).toEqual([false]);
    expect(sentences("1/2 + 1/4 = 3/4, x − 3 = 7, 3:15")).toEqual([]);
  });

  it("reads a sentence that ends a sentence (trailing full stop), and still keeps decimals whole (OPS-16)", () => {
    expect(sentences("So 7 + 5 = 12.").map((s) => s.ok)).toEqual([true]);
    expect(sentences("So 7 + 5 = 13.").map((s) => s.ok)).toEqual([false]);
    expect(sentences("Add: 6 + 9 = 15. Then 15 − 6 = 9.").map((s) => s.ok)).toEqual([true, true]);
    expect(sentences("1.5 + 1 = 2.5.").map((s) => s.ok)).toEqual([true]);
    expect(sentences("17 ÷ 2 = 8 r 1.").map((s) => s.ok)).toEqual([false]);
  });
});

describe("every platform plan", () => {
  it("parses and names a real step", () => {
    expect(platformPlanErrors(PLATFORM_PLANS)).toEqual([]);
  });

  it("is written as 'I can …' for the student", () => {
    for (const { code, plan } of PLANS) expect(plan.objective, code).toMatch(/^I can /);
  });

  it("has only true number sentences", () => {
    for (const { code, plan } of PLANS) {
      const wrong = strings(plan).flatMap(sentences).filter((s) => !s.ok);
      expect(wrong.map((s) => s.text), code).toEqual([]);
    }
  });

  it("Mathematics: a worked example whose answer is a number shows the number sentence that gives it", () => {
    for (const { code, plan, step } of PLANS) {
      if (step.subject !== "MATHEMATICS") continue;
      for (const w of plan.teach.workedExamples) {
        const lead = /^\$?(\d+(?:\.\d+)?)(?![\d/:])/.exec(w.answer);
        if (!lead) continue;
        const found = [w.problem, ...w.steps, w.answer].flatMap(sentences);
        expect(found.some((s) => s.numbers.includes(Number(lead[1]))), `${code}: ${w.problem} → ${w.answer}`).toBe(true);
      }
    }
  });

  it("uses Australian spelling", () => {
    const US = /\b(color|colors|colored|centers?|centered|math|favorite|favor|mom|gray|neighbor|behavior|organize|realize|recognize|eraser|candy|cookies?|meters?|liters?)\b/i;
    for (const { code, plan } of PLANS) {
      const bad = strings(plan).filter((s) => US.test(s));
      expect(bad, code).toEqual([]);
    }
  });

  it("gives a student no answers and no support note", () => {
    for (const { code, plan } of PLANS) {
      const v = studentView(plan);
      expect(v, code).not.toHaveProperty("support");
      expect(v.teach.workedExamples.some((w) => "answer" in w), code).toBe(false);
      expect([v.warmUp, v.guided, v.independent, v.fastFinisher].flatMap((a) => a?.items ?? []).some((i) => "answer" in i), code).toBe(false);
      if (plan.support) expect(JSON.stringify(v), code).not.toContain(plan.support);
    }
  });

  it("never repeats one of its step's Quick Check or Practice Sheet questions", () => {
    for (const { code, plan, step } of PLANS) {
      const check = new Set([0, 1, 2, 3, 4, 5, 6].flatMap((v) => step.items(v).map((i) => norm(i.question))));
      const used = [...plan.teach.workedExamples.map((w) => w.problem), ...items(plan).map((i) => i.prompt)].map(norm);
      expect(used.filter((u) => check.has(u)), code).toEqual([]);
    }
  });
});

describe("Year 1 (LP-6)", () => {
  const YEAR1 = [...stepsFor(ALL_STEPS, "ENGLISH", 1), ...stepsFor(ALL_STEPS, "MATHEMATICS", 1)].map(codeOf);
  const year1 = PLANS.filter(({ step }) => step.year === 1);

  it("has a plan for each of the 14 steps, and only those", () => {
    expect(YEAR1).toHaveLength(14);
    expect(year1.map((p) => p.code).sort()).toEqual([...YEAR1].sort());
  });

  it("follows the slice: 2–3 criteria, a 5-minute warm-up, 2–3 worked examples, 3–4 guided and 6–8 independent items, a fast finisher and a support note", () => {
    for (const { code, plan } of year1) {
      expect(plan.successCriteria.length, code).toBeGreaterThanOrEqual(2);
      expect(plan.successCriteria.length, code).toBeLessThanOrEqual(3);
      expect(plan.minutes.warmUp, code).toBe(5);
      expect(plan.teach.workedExamples.length, code).toBeGreaterThanOrEqual(2);
      expect(plan.teach.workedExamples.length, code).toBeLessThanOrEqual(3);
      expect(plan.guided.items?.length ?? 0, code).toBeGreaterThanOrEqual(3);
      expect(plan.guided.items?.length ?? 0, code).toBeLessThanOrEqual(4);
      expect(plan.independent.items?.length ?? 0, code).toBeGreaterThanOrEqual(6);
      expect(plan.independent.items?.length ?? 0, code).toBeLessThanOrEqual(8);
      expect(plan.fastFinisher, code).toBeDefined();
      expect(plan.support, code).toBeTruthy();
      expect(plan.vocabulary.length, code).toBeGreaterThan(0);
      expect(plan.resources.length, code).toBeGreaterThan(0);
    }
  });

  it("Mathematics worked examples go concrete, then pictorial, then abstract", () => {
    for (const { code, plan, step } of year1) {
      if (step.subject !== "MATHEMATICS") continue;
      const [first, second] = plan.teach.workedExamples.map((w) => norm(w.problem));
      expect(first, code).toMatch(/counter|stick|cube|coin|chart|plate|calendar|ten frame/);
      expect(second, code).toMatch(/draw|number line|colour|chart|strip|tally/);
    }
  });

  it("English teaches I do, then we do, then you do", () => {
    for (const { code, plan, step } of year1) {
      if (step.subject !== "ENGLISH") continue;
      expect(plan.teach.workedExamples.every((w) => /^I do\b/.test(w.problem)), code).toBe(true);
      expect(plan.guided.title, code).toMatch(/^We do/);
      expect(plan.independent.title, code).toMatch(/^You do/);
    }
  });

  it("reads the Year 1 passage in at least two English plans", () => {
    expect(year1.filter(({ plan }) => plan.passageStep === "EN-COMP-1A").length).toBeGreaterThanOrEqual(2);
  });
});

describe("Year 4 (LP-9)", () => {
  const YEAR4 = [...stepsFor(ALL_STEPS, "ENGLISH", 4), ...stepsFor(ALL_STEPS, "MATHEMATICS", 4)].map(codeOf);
  const year4 = PLANS.filter(({ step }) => step.year === 4);

  it("has a plan for each of the 14 steps, and only those", () => {
    expect(YEAR4).toHaveLength(14);
    expect(year4.map((p) => p.code).sort()).toEqual([...YEAR4].sort());
  });

  it("follows the slice: 2–3 criteria, a 5-minute warm-up, 2–3 worked examples, 3–4 guided and 6–8 independent items, a fast finisher and a support note", () => {
    for (const { code, plan } of year4) {
      expect(plan.successCriteria.length, code).toBeGreaterThanOrEqual(2);
      expect(plan.successCriteria.length, code).toBeLessThanOrEqual(3);
      expect(plan.minutes.warmUp, code).toBe(5);
      expect(plan.teach.workedExamples.length, code).toBeGreaterThanOrEqual(2);
      expect(plan.teach.workedExamples.length, code).toBeLessThanOrEqual(3);
      expect(plan.guided.items?.length ?? 0, code).toBeGreaterThanOrEqual(3);
      expect(plan.guided.items?.length ?? 0, code).toBeLessThanOrEqual(4);
      expect(plan.independent.items?.length ?? 0, code).toBeGreaterThanOrEqual(6);
      expect(plan.independent.items?.length ?? 0, code).toBeLessThanOrEqual(8);
      expect(plan.fastFinisher, code).toBeDefined();
      expect(plan.support, code).toBeTruthy();
      expect(plan.vocabulary.length, code).toBeGreaterThan(0);
      expect(plan.resources.length, code).toBeGreaterThan(0);
    }
  });

  it("Mathematics worked examples go concrete, then pictorial, then abstract", () => {
    for (const { code, plan, step } of year4) {
      if (step.subject !== "MATHEMATICS") continue;
      const [first, second] = plan.teach.workedExamples.map((w) => norm(w.problem));
      expect(first, code).toMatch(/counter|cube|mab|coin|tile|strip|clock|paper|ruler|scale/);
      expect(second, code).toMatch(/draw|number line|timeline|grid|bar model|diagram|shade/);
    }
  });

  it("English teaches I do, then we do, then you do", () => {
    for (const { code, plan, step } of year4) {
      if (step.subject !== "ENGLISH") continue;
      expect(plan.teach.workedExamples.every((w) => /^I do\b/.test(w.problem)), code).toBe(true);
      expect(plan.guided.title, code).toMatch(/^We do/);
      expect(plan.independent.title, code).toMatch(/^You do/);
    }
  });

  it("reads the Year 4 passage in at least two English plans", () => {
    expect(year4.filter(({ plan }) => plan.passageStep === "EN-COMP-4A").length).toBeGreaterThanOrEqual(2);
  });
});

describe("Year 6 (LP-11)", () => {
  const YEAR6 = [...stepsFor(ALL_STEPS, "ENGLISH", 6), ...stepsFor(ALL_STEPS, "MATHEMATICS", 6)].map(codeOf);
  const year6 = PLANS.filter(({ step }) => step.year === 6);

  it("has a plan for each of the 14 steps, and only those", () => {
    expect(YEAR6).toHaveLength(14);
    expect(year6.map((p) => p.code).sort()).toEqual([...YEAR6].sort());
  });

  it("follows the slice: 2–3 criteria, a 5-minute warm-up, 2–3 worked examples, 3–4 guided and 6–8 independent items, a fast finisher and a support note", () => {
    for (const { code, plan } of year6) {
      expect(plan.successCriteria.length, code).toBeGreaterThanOrEqual(2);
      expect(plan.successCriteria.length, code).toBeLessThanOrEqual(3);
      expect(plan.minutes.warmUp, code).toBe(5);
      expect(plan.teach.workedExamples.length, code).toBeGreaterThanOrEqual(2);
      expect(plan.teach.workedExamples.length, code).toBeLessThanOrEqual(3);
      expect(plan.guided.items?.length ?? 0, code).toBeGreaterThanOrEqual(3);
      expect(plan.guided.items?.length ?? 0, code).toBeLessThanOrEqual(4);
      expect(plan.independent.items?.length ?? 0, code).toBeGreaterThanOrEqual(6);
      expect(plan.independent.items?.length ?? 0, code).toBeLessThanOrEqual(8);
      expect(plan.fastFinisher, code).toBeDefined();
      expect(plan.support, code).toBeTruthy();
      expect(plan.vocabulary.length, code).toBeGreaterThan(0);
      expect(plan.resources.length, code).toBeGreaterThan(0);
    }
  });

  it("Mathematics worked examples go concrete, then pictorial, then abstract", () => {
    for (const { code, plan, step } of year6) {
      if (step.subject !== "MATHEMATICS") continue;
      const [first, second] = plan.teach.workedExamples.map((w) => norm(w.problem));
      expect(first, code).toMatch(/counter|cube|coin|card|block|thermometer|fraction strip|tile|ruler|tape|jug|protractor|paper/);
      expect(second, code).toMatch(/draw|number line|diagram|bar model|grid/);
    }
  });

  it("English teaches I do, then we do, then you do", () => {
    for (const { code, plan, step } of year6) {
      if (step.subject !== "ENGLISH") continue;
      expect(plan.teach.workedExamples.every((w) => /^I do\b/.test(w.problem)), code).toBe(true);
      expect(plan.guided.title, code).toMatch(/^We do/);
      expect(plan.independent.title, code).toMatch(/^You do/);
    }
  });

  it("reads the Year 6 passage in at least two English plans", () => {
    expect(year6.filter(({ plan }) => plan.passageStep === "EN-COMP-6A").length).toBeGreaterThanOrEqual(2);
  });
});

describe("Year 2 (LP-7)", () => {
  const YEAR2 = [...stepsFor(ALL_STEPS, "ENGLISH", 2), ...stepsFor(ALL_STEPS, "MATHEMATICS", 2)].map(codeOf);
  const year2 = PLANS.filter(({ step }) => step.year === 2);

  it("has a plan for each of the 14 steps, and only those", () => {
    expect(YEAR2).toHaveLength(14);
    expect(year2.map((p) => p.code).sort()).toEqual([...YEAR2].sort());
  });

  it("follows the slice: 2–3 criteria, a 5-minute warm-up, 2–3 worked examples, 3–4 guided and 6–8 independent items, a fast finisher and a support note", () => {
    for (const { code, plan } of year2) {
      expect(plan.successCriteria.length, code).toBeGreaterThanOrEqual(2);
      expect(plan.successCriteria.length, code).toBeLessThanOrEqual(3);
      expect(plan.minutes.warmUp, code).toBe(5);
      expect(plan.teach.workedExamples.length, code).toBeGreaterThanOrEqual(2);
      expect(plan.teach.workedExamples.length, code).toBeLessThanOrEqual(3);
      expect(plan.guided.items?.length ?? 0, code).toBeGreaterThanOrEqual(3);
      expect(plan.guided.items?.length ?? 0, code).toBeLessThanOrEqual(4);
      expect(plan.independent.items?.length ?? 0, code).toBeGreaterThanOrEqual(6);
      expect(plan.independent.items?.length ?? 0, code).toBeLessThanOrEqual(8);
      expect(plan.fastFinisher, code).toBeDefined();
      expect(plan.support, code).toBeTruthy();
      expect(plan.vocabulary.length, code).toBeGreaterThan(0);
      expect(plan.resources.length, code).toBeGreaterThan(0);
    }
  });

  it("Mathematics worked examples go concrete, then pictorial, then abstract", () => {
    for (const { code, plan, step } of year2) {
      if (step.subject !== "MATHEMATICS") continue;
      const [first, second] = plan.teach.workedExamples.map((w) => norm(w.problem));
      expect(first, code).toMatch(/counter|stick|cube|coin|chart|plate|calendar|ten frame/);
      expect(second, code).toMatch(/draw|number line|colour|chart|strip|tally/);
    }
  });

  it("English teaches I do, then we do, then you do", () => {
    for (const { code, plan, step } of year2) {
      if (step.subject !== "ENGLISH") continue;
      expect(plan.teach.workedExamples.every((w) => /^I do\b/.test(w.problem)), code).toBe(true);
      expect(plan.guided.title, code).toMatch(/^We do/);
      expect(plan.independent.title, code).toMatch(/^You do/);
    }
  });

  it("reads the Year 2 passage in at least two English plans", () => {
    expect(year2.filter(({ plan }) => plan.passageStep === "EN-COMP-2A").length).toBeGreaterThanOrEqual(2);
  });
});

describe("Year 5 (LP-10)", () => {
  const YEAR5 = [...stepsFor(ALL_STEPS, "ENGLISH", 5), ...stepsFor(ALL_STEPS, "MATHEMATICS", 5)].map(codeOf);
  const year5 = PLANS.filter(({ step }) => step.year === 5);

  it("has a plan for each of the 14 steps, and only those", () => {
    expect(YEAR5).toHaveLength(14);
    expect(year5.map((p) => p.code).sort()).toEqual([...YEAR5].sort());
  });

  it("follows the slice: 2–3 criteria, a 5-minute warm-up, 2–3 worked examples, 3–4 guided and 6–8 independent items, a fast finisher and a support note", () => {
    for (const { code, plan } of year5) {
      expect(plan.successCriteria.length, code).toBeGreaterThanOrEqual(2);
      expect(plan.successCriteria.length, code).toBeLessThanOrEqual(3);
      expect(plan.minutes.warmUp, code).toBe(5);
      expect(plan.teach.workedExamples.length, code).toBeGreaterThanOrEqual(2);
      expect(plan.teach.workedExamples.length, code).toBeLessThanOrEqual(3);
      expect(plan.guided.items?.length ?? 0, code).toBeGreaterThanOrEqual(3);
      expect(plan.guided.items?.length ?? 0, code).toBeLessThanOrEqual(4);
      expect(plan.independent.items?.length ?? 0, code).toBeGreaterThanOrEqual(6);
      expect(plan.independent.items?.length ?? 0, code).toBeLessThanOrEqual(8);
      expect(plan.fastFinisher, code).toBeDefined();
      expect(plan.support, code).toBeTruthy();
      expect(plan.vocabulary.length, code).toBeGreaterThan(0);
      expect(plan.resources.length, code).toBeGreaterThan(0);
    }
  });

  it("Mathematics worked examples go concrete, then pictorial, then abstract", () => {
    // Year 5 materials: MAB, square tiles, fraction strips, coins, a geared clock.
    for (const { code, plan, step } of year5) {
      if (step.subject !== "MATHEMATICS") continue;
      const [first, second] = plan.teach.workedExamples.map((w) => norm(w.problem));
      expect(first, code).toMatch(/counter|cube|coin|chart|mab|tile|strip|clock/);
      expect(second, code).toMatch(/draw|number line|colour|chart|strip|tally/);
    }
  });

  it("English teaches I do, then we do, then you do", () => {
    for (const { code, plan, step } of year5) {
      if (step.subject !== "ENGLISH") continue;
      expect(plan.teach.workedExamples.every((w) => /^I do\b/.test(w.problem)), code).toBe(true);
      expect(plan.guided.title, code).toMatch(/^We do/);
      expect(plan.independent.title, code).toMatch(/^You do/);
    }
  });

  it("reads the Year 5 passage in at least two English plans", () => {
    expect(year5.filter(({ plan }) => plan.passageStep === "EN-COMP-5A").length).toBeGreaterThanOrEqual(2);
  });
});

describe("Year 3 (LP-8)", () => {
  const YEAR3 = [...stepsFor(ALL_STEPS, "ENGLISH", 3), ...stepsFor(ALL_STEPS, "MATHEMATICS", 3)].map(codeOf);
  const year3 = PLANS.filter(({ step }) => step.year === 3);

  it("has a plan for each of the 14 steps, and only those", () => {
    expect(YEAR3).toHaveLength(14);
    expect(year3.map((p) => p.code).sort()).toEqual([...YEAR3].sort());
  });

  it("follows the slice: 2–3 criteria, a 5-minute warm-up, 2–3 worked examples, 3–4 guided and 6–8 independent items, a fast finisher and a support note", () => {
    for (const { code, plan } of year3) {
      expect(plan.successCriteria.length, code).toBeGreaterThanOrEqual(2);
      expect(plan.successCriteria.length, code).toBeLessThanOrEqual(3);
      expect(plan.minutes.warmUp, code).toBe(5);
      expect(plan.teach.workedExamples.length, code).toBeGreaterThanOrEqual(2);
      expect(plan.teach.workedExamples.length, code).toBeLessThanOrEqual(3);
      expect(plan.guided.items?.length ?? 0, code).toBeGreaterThanOrEqual(3);
      expect(plan.guided.items?.length ?? 0, code).toBeLessThanOrEqual(4);
      expect(plan.independent.items?.length ?? 0, code).toBeGreaterThanOrEqual(6);
      expect(plan.independent.items?.length ?? 0, code).toBeLessThanOrEqual(8);
      expect(plan.fastFinisher, code).toBeDefined();
      expect(plan.support, code).toBeTruthy();
      expect(plan.vocabulary.length, code).toBeGreaterThan(0);
      expect(plan.resources.length, code).toBeGreaterThan(0);
    }
  });

  it("Mathematics worked examples go concrete, then pictorial, then abstract", () => {
    for (const { code, plan, step } of year3) {
      if (step.subject !== "MATHEMATICS") continue;
      const [first, second] = plan.teach.workedExamples.map((w) => norm(w.problem));
      expect(first, code).toMatch(/counter|stick|cube|coin|chart|plate|calendar|ten frame|ruler|clock/);
      expect(second, code).toMatch(/draw|number line|colour|chart|strip|tally/);
    }
  });

  it("English teaches I do, then we do, then you do", () => {
    for (const { code, plan, step } of year3) {
      if (step.subject !== "ENGLISH") continue;
      expect(plan.teach.workedExamples.every((w) => /^I do\b/.test(w.problem)), code).toBe(true);
      expect(plan.guided.title, code).toMatch(/^We do/);
      expect(plan.independent.title, code).toMatch(/^You do/);
    }
  });

  it("reads the Year 3 passage in at least two English plans", () => {
    expect(year3.filter(({ plan }) => plan.passageStep === "EN-COMP-3A").length).toBeGreaterThanOrEqual(2);
  });
});
