// @featuretrace:lesson-plans — LP-1: one LessonPlan shape, validated, stored in AgeAssessmentLesson.contentData; platform plans in code.
// Layer: test
// Data flow: tests → parseLessonPlan / studentView / lessonPlanOf / withPlan / platformPlanErrors / skillLessons (global)
import { ALL_STEPS } from "@/lib/curriculum";
import { codeOf } from "@/lib/curriculum/skill-map";
import { resolveLessons } from "@/lib/academic/curriculum";
import {
  lessonMinutes,
  lessonPlanOf,
  parseLessonPlan,
  platformPlanErrors,
  studentView,
  withPlan,
  type LessonPlan,
} from "@/lib/curriculum/lesson-plan";
import { PLATFORM_PLANS } from "@/lib/curriculum/plans";
import { skillLessons } from "@/prisma/seed-curriculum";

const activity = (title: string) => ({ title, steps: ["Do this first.", "Then do this."], items: [{ prompt: "3 + 4 = ?", answer: "7 (3 + 4 = 7)" }] });

const PLAN: LessonPlan = {
  version: 1,
  objective: "I can add two numbers up to 20.",
  successCriteria: ["I start at the bigger number.", "I count on the smaller number."],
  vocabulary: [{ word: "add", meaning: "put together to find how many altogether" }],
  warmUp: activity("Count on from a number"),
  teach: {
    explain: "Start at the bigger number and count on.",
    workedExamples: [{ problem: "8 + 5 = ?", steps: ["Start at 8.", "Count on 5: 9, 10, 11, 12, 13."], answer: "13 (8 + 5 = 13)" }],
  },
  guided: activity("Together on whiteboards"),
  independent: activity("On your own"),
  fastFinisher: activity("Make your own"),
  support: "Use a ten frame and counters.",
  resources: ["Counters", "Ten frames"],
  minutes: { warmUp: 5, teach: 8, guided: 7, independent: 7, check: 3 },
};

const clone = (): LessonPlan => structuredClone(PLAN);
const errorsOf = (json: unknown, minutes?: number) => {
  const r = parseLessonPlan(json, minutes);
  return r.ok ? [] : r.errors;
};

describe("parseLessonPlan", () => {
  it("accepts a full plan and returns it", () => {
    const r = parseLessonPlan(PLAN, 30);
    expect(r).toEqual({ ok: true, plan: PLAN });
  });

  it("accepts a plan with no fast-finisher, support or vocabulary", () => {
    const { fastFinisher: _f, support: _s, ...rest } = clone();
    expect(parseLessonPlan({ ...rest, vocabulary: [] }, 30).ok).toBe(true);
  });

  it("refuses a plan without an objective", () => {
    const p: Partial<LessonPlan> = clone();
    delete p.objective;
    expect(errorsOf(p).join()).toMatch(/objective/);
  });

  it("refuses 0 or 6 success criteria", () => {
    expect(errorsOf({ ...clone(), successCriteria: [] }).join()).toMatch(/successCriteria/);
    expect(errorsOf({ ...clone(), successCriteria: ["a1", "a2", "a3", "a4", "a5", "a6"] }).join()).toMatch(/successCriteria/);
  });

  it("refuses a plan with no worked example", () => {
    expect(errorsOf({ ...clone(), teach: { explain: "Explain.", workedExamples: [] } }).join()).toMatch(/workedExamples/);
  });

  it("refuses a string over its limit", () => {
    expect(errorsOf({ ...clone(), objective: "x".repeat(201) }).join()).toMatch(/objective/);
    expect(errorsOf({ ...clone(), resources: ["y".repeat(201)] }).join()).toMatch(/resources/);
  });

  it("refuses minutes over the lesson's estimated minutes, and bad minutes", () => {
    expect(errorsOf(clone(), 29).join()).toMatch(/minutes/);
    expect(errorsOf(clone(), 30)).toEqual([]);
    expect(errorsOf({ ...clone(), minutes: { ...PLAN.minutes, check: -1 } }).join()).toMatch(/minutes\.check/);
  });

  it("refuses an unknown version and anything that is not an object", () => {
    expect(errorsOf({ ...clone(), version: 2 }).join()).toMatch(/version/);
    expect(errorsOf(null).length).toBeGreaterThan(0);
    expect(errorsOf([PLAN]).length).toBeGreaterThan(0);
  });

  it("refuses a passage step that does not exist", () => {
    expect(errorsOf({ ...clone(), passageStep: "EN-COMP-1Z" }).join()).toMatch(/passageStep/);
    expect(errorsOf({ ...clone(), passageStep: "EN-COMP-1A" })).toEqual([]);
  });
});

describe("studentView", () => {
  it("drops the support note and every answer until the worked examples are revealed", () => {
    const v = studentView(PLAN);
    expect(v).not.toHaveProperty("support");
    expect(v.teach.workedExamples[0]).not.toHaveProperty("answer");
    expect(v.guided.items?.[0]).not.toHaveProperty("answer");
    expect(v.fastFinisher?.items?.[0]).not.toHaveProperty("answer");
    expect(JSON.stringify(v)).not.toContain("Use a ten frame");
    expect(JSON.stringify(v)).not.toContain("(3 + 4 = 7)");
  });

  it("shows worked-example answers once revealed, never practice answers", () => {
    const v = studentView(PLAN, true);
    expect(v.teach.workedExamples[0].answer).toBe("13 (8 + 5 = 13)");
    expect(v.independent.items?.[0]).not.toHaveProperty("answer");
  });
});

describe("lessonPlanOf and the centre copy", () => {
  const row = (centreId: string | null, contentData: unknown, isActive = true) => ({
    id: centreId ?? "platform",
    assessmentAgeId: "age6",
    subject: "MATHEMATICS",
    lessonNumber: 3,
    centreId,
    estimatedMinutes: 30,
    contentData: contentData as never,
    skillStep: { code: "MA-ADD-1A", isActive },
  });
  const platform = { "MA-ADD-1A": PLAN };

  it("a lesson without a plan has none", () => {
    expect(lessonPlanOf({ ...row("c1", null), skillStep: null })).toBeNull();
    expect(lessonPlanOf(row("c1", { videos: [] }))).toBeNull();
  });

  it("a platform lesson reads its step's platform plan, or the stored one", () => {
    expect(lessonPlanOf(row(null, null), platform)).toEqual(PLAN);
    expect(lessonPlanOf(row(null, { lessonPlan: PLAN }), {})).toEqual(PLAN);
  });

  it("a centre copy with its own plan wins over the platform plan", () => {
    const own = { ...clone(), objective: "I can add with my centre's method." };
    const [winner] = resolveLessons([row(null, null), row("c1", { lessonPlan: own })]);
    expect(lessonPlanOf(winner, platform)?.objective).toBe(own.objective);
  });

  it("a stored plan that does not parse is ignored", () => {
    expect(lessonPlanOf(row("c1", { lessonPlan: { ...PLAN, objective: "" } }), platform)).toBeNull();
  });

  it("a deactivated step's plan is ignored", () => {
    expect(lessonPlanOf(row(null, null, false), platform)).toBeNull();
    expect(lessonPlanOf(row("c1", { lessonPlan: PLAN }, false), platform)).toBeNull();
  });

  it("withPlan keeps other keys already in contentData", () => {
    expect(withPlan({ videos: ["v1"], worksheets: ["w1"] }, PLAN)).toEqual({ videos: ["v1"], worksheets: ["w1"], lessonPlan: PLAN });
    expect(withPlan(null, PLAN)).toEqual({ lessonPlan: PLAN });
    expect(withPlan(["odd"], PLAN)).toEqual({ lessonPlan: PLAN });
  });
});

describe("platform plans in code", () => {
  it("every platform plan names a real step and parses within its lesson's minutes", () => {
    expect(platformPlanErrors(PLATFORM_PLANS)).toEqual([]);
  });

  it("a plan keyed to a step code that does not exist fails the check", () => {
    expect(platformPlanErrors({ "MA-ADD-1Z": PLAN }).join()).toMatch(/MA-ADD-1Z/);
  });

  it("a plan over its lesson's minutes fails the check", () => {
    expect(lessonMinutes(1)).toBe(30);
    const long = { ...clone(), minutes: { ...PLAN.minutes, independent: 20 } };
    expect(platformPlanErrors({ "MA-ADD-1A": long }).join()).toMatch(/MA-ADD-1A.*minutes/);
  });

  it("the seed writes a step's plan into contentData of the lesson of that step, and nothing for steps without one", () => {
    const lessons = skillLessons("MATHEMATICS", 6, { "MA-ADD-1A": PLAN });
    const withPlanRow = lessons.find((l) => l.stepCode === "MA-ADD-1A");
    expect(withPlanRow?.contentData).toEqual({ lessonPlan: PLAN });
    expect(lessons.filter((l) => l.stepCode !== "MA-ADD-1A").every((l) => l.contentData === undefined)).toBe(true);
    expect(ALL_STEPS.some((s) => codeOf(s) === "MA-ADD-1A")).toBe(true);
  });
});
