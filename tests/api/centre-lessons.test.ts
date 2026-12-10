// @featuretrace:lesson-plans — LP-5: the rules for a centre's copy of a lesson (copied-from marker, platform changed, Quick Check wording, save input).
// Layer: test
// Data flow: tests → lib/curriculum/centre-lessons.ts (pure, centre-scoped)
import { errorsAt } from "@/components/curriculum/LessonPlanEditor";
import { blankPlan, copiedFromOf, copyContentData, parseCentreLessonInput, planHash, nextLessonNumber, platformChanged, questionWording, rewordQuestions } from "@/lib/curriculum/centre-lessons";
import { PLAN } from "./lesson-plan.fixture";

const NOW = new Date("2026-12-10T00:00:00Z");

describe("copyContentData / copiedFromOf", () => {
  it("keeps other keys, sets the plan and marks where it came from", () => {
    const data = copyContentData({ videos: ["v1"], lessonPlan: { old: true } }, PLAN, "p1", NOW);
    expect(data.videos).toEqual(["v1"]);
    expect(data.lessonPlan).toEqual(PLAN);
    expect(copiedFromOf(data)).toEqual({ lessonId: "p1", planHash: planHash(PLAN), copiedAt: NOW.toISOString() });
  });

  it("a platform lesson with no plan gives a copy with no plan", () => {
    const data = copyContentData({ lessonPlan: { stale: true } }, null, "p1", NOW);
    expect(data.lessonPlan).toBeUndefined();
    expect(copiedFromOf(data)?.planHash).toBeNull();
  });

  it("a lesson written by the centre has no copied-from marker", () => {
    expect(copiedFromOf({ lessonPlan: PLAN })).toBeNull();
    expect(copiedFromOf(null)).toBeNull();
    expect(copiedFromOf({ copiedFrom: { lessonId: 3 } })).toBeNull();
  });
});

describe("planHash", () => {
  it("is the same whatever the key order (code object or a jsonb round-trip)", () => {
    const reordered = JSON.parse(JSON.stringify({ minutes: PLAN.minutes, version: 1, ...PLAN }));
    const shuffled = Object.fromEntries(Object.entries(reordered).reverse());
    expect(planHash(shuffled)).toBe(planHash(PLAN));
    expect(planHash({ ...PLAN, objective: "x" })).not.toBe(planHash(PLAN));
  });
});

describe("platformChanged", () => {
  const copy = copyContentData(null, PLAN, "p1", NOW);
  it("false while the platform plan is the one copied", () => expect(platformChanged(copy, { ...PLAN })).toBe(false));
  it("true once the platform plan changed after the copy", () => expect(platformChanged(copy, { ...PLAN, objective: "I can add in a new way." })).toBe(true));
  it("true when the platform lesson gained a plan", () => expect(platformChanged(copyContentData(null, null, "p1", NOW), PLAN)).toBe(true));
  it("false for a lesson the centre wrote (nothing to compare with)", () => expect(platformChanged({ lessonPlan: PLAN }, PLAN)).toBe(false));
});

describe("rewordQuestions", () => {
  const qs = [{ question: "3 + 4 = ?", type: "short", answer: "7" }, { question: "5 + 5 = ?", options: ["9", "10"] }];

  it("changes only the wording; answers and options stay", () => {
    const r = rewordQuestions(qs, ["What is 3 + 4?", "5 + 5 = ?"]);
    expect(r).toEqual({ ok: true, questions: [{ question: "What is 3 + 4?", type: "short", answer: "7" }, { question: "5 + 5 = ?", options: ["9", "10"] }] });
  });

  it("refuses a different number of questions", () => {
    expect(rewordQuestions(qs, ["only one"])).toEqual({ ok: false, errors: ["quickCheck needs 2 entries, one per question"] });
  });

  it("refuses an empty or over-long question", () => {
    const r = rewordQuestions(qs, ["", "x".repeat(301)]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toEqual(["quickCheck[0] is required", "quickCheck[1] is longer than 300 characters"]);
  });

  it("refuses when the stored questions are not a list", () => {
    expect(rewordQuestions({ bad: true }, ["a"]).ok).toBe(false);
  });
});

describe("parseCentreLessonInput", () => {
  it("accepts a title, a valid plan and Quick Check wording", () => {
    const r = parseCentreLessonInput({ title: "  Add within 20 ", plan: PLAN, quickCheck: ["a"] }, 30);
    expect(r).toEqual({ ok: true, input: { title: "Add within 20", plan: PLAN, quickCheck: ["a"] } });
  });

  it("returns every field error together", () => {
    const r = parseCentreLessonInput({ title: "", plan: { ...PLAN, objective: "", successCriteria: [] } }, 30);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toEqual(expect.arrayContaining(["title is required", "objective is required", "successCriteria needs 1 to 5 entries"]));
  });

  it("checks minutes against the lesson's time", () => {
    const r = parseCentreLessonInput({ title: "T", plan: PLAN }, 20);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join()).toContain("more than the lesson's 20");
  });

  it("refuses Quick Check wording that is not a list of strings", () => {
    const r = parseCentreLessonInput({ title: "T", plan: PLAN, quickCheck: [1] }, 30);
    expect(r).toEqual({ ok: false, errors: ["quickCheck must be a list of questions"] });
  });

  it("a body that is not an object is refused", () => {
    expect(parseCentreLessonInput(null, 30).ok).toBe(false);
  });
});

describe("blankPlan / errorsAt", () => {
  it("a blank plan fits the lesson's minutes and is refused until filled in", () => {
    const plan = blankPlan(45);
    expect(Object.values(plan.minutes).reduce((a, b) => a + b, 0)).toBe(45);
    const r = parseCentreLessonInput({ title: "New lesson", plan }, 45);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toEqual(expect.arrayContaining(["objective is required", "teach.explain is required", "guided.title is required"]));
  });

  it("errorsAt finds a field's own errors and those inside it, not a field whose name merely starts the same", () => {
    const errors = ["guided.steps[0] is required", "guided is required", "guidedX is required", "teach.explain is required"];
    expect(errorsAt(errors, "guided")).toEqual(["guided.steps[0] is required", "guided is required"]);
    expect(errorsAt(errors, "teach.explain")).toEqual(["teach.explain is required"]);
  });
});

describe("questionWording", () => {
  it("reads each question's wording", () => expect(questionWording([{ question: "a" }, { question: "b", answer: "x" }])).toEqual(["a", "b"]));
  it("null for no questions or an unknown shape", () => {
    expect(questionWording([])).toBeNull();
    expect(questionWording([{ prompt: "a" }])).toBeNull();
    expect(questionWording(undefined)).toBeNull();
  });
});

describe("nextLessonNumber", () => {
  it("takes the first free number, filling a gap", () => {
    expect(nextLessonNumber([1, 2, 3])).toBe(4);
    expect(nextLessonNumber([1, 3])).toBe(2);
    expect(nextLessonNumber([])).toBe(1);
  });
  it("null when the level already has 25 lessons", () => expect(nextLessonNumber(Array.from({ length: 25 }, (_, i) => i + 1))).toBeNull());
});
