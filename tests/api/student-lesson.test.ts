// @featuretrace:lesson-plans — LP-3: the online lesson for the student (screens by age band, Try one check).
// Layer: test
// Data flow: tests → lessonScreens / screenText / tryItem / checkTry (global)
// Related: lib/curriculum/student-lesson.ts
import { checkTry, lessonScreens, screenText, tryItem } from "@/lib/curriculum/student-lesson";
import { studentView, type LessonPlan } from "@/lib/curriculum/lesson-plan";
import { PLAN } from "./lesson-plan.fixture";

const two: LessonPlan = {
  ...PLAN,
  vocabulary: [...PLAN.vocabulary, { word: "total", meaning: "how many altogether" }],
  teach: { ...PLAN.teach, workedExamples: [...PLAN.teach.workedExamples, { problem: "9 + 4 = ?", steps: ["Start at 9."], answer: "13" }] },
};

describe("lessonScreens", () => {
  it("runs Learn → See it → Try one → Quick Check, in that order, for every band", () => {
    for (const tier of ["tier1", "tier2", "tier3"] as const) {
      const parts = lessonScreens(studentView(two), tier).map((s) => s.part);
      const firstOf = (p: string) => parts.indexOf(p as never);
      expect(firstOf("learn")).toBe(0);
      expect(firstOf("learn")).toBeLessThan(firstOf("see"));
      expect(firstOf("see")).toBeLessThan(firstOf("try"));
      expect(parts.at(-1)).toBe("check");
      expect(parts.filter((p) => p === "try")).toHaveLength(1);
    }
  });

  it("5–8 gets one idea per screen: objective, explanation and each new word on its own", () => {
    const learn = lessonScreens(studentView(two), "tier1").filter((s) => s.part === "learn");
    expect(learn).toHaveLength(2 + two.vocabulary.length);
    for (const s of learn) if (s.part === "learn") expect((s.words?.length ?? 0) <= 1).toBe(true);
  });

  it("14+ gets fewer screens: one Learn and one See it", () => {
    const teen = lessonScreens(studentView(two), "tier3");
    const middle = lessonScreens(studentView(two), "tier2");
    expect(teen.filter((s) => s.part === "learn")).toHaveLength(1);
    expect(teen.filter((s) => s.part === "see")).toHaveLength(1);
    expect(middle.filter((s) => s.part === "see")).toHaveLength(two.teach.workedExamples.length);
    expect(teen.length).toBeLessThan(lessonScreens(studentView(two), "tier1").length);
  });

  it("edge: no practice items → no Try one screen", () => {
    const none: LessonPlan = { ...PLAN, guided: { title: "Talk", steps: ["Talk about it."] }, independent: { title: "Draw", steps: ["Draw it."] } };
    expect(lessonScreens(studentView(none), "tier2").some((s) => s.part === "try")).toBe(false);
  });
});

describe("screenText (Read to me)", () => {
  it("reads the screen's words and never an unrevealed answer", () => {
    const plan = studentView(PLAN);
    const see = lessonScreens(plan, "tier1").find((s) => s.part === "see")!;
    const text = screenText(plan, see);
    expect(text).toContain("8 + 5");
    expect(text).not.toContain("13 (8 + 5 = 13)");
    const learn = screenText(plan, lessonScreens(plan, "tier1")[0]);
    expect(learn).toContain(PLAN.objective);
  });
});

describe("tryItem", () => {
  it("is the first guided item, else the first independent one, else none", () => {
    expect(tryItem(PLAN)).toEqual(PLAN.guided.items![0]);
    expect(tryItem({ ...PLAN, guided: { title: "g", steps: ["s"] } })).toEqual(PLAN.independent.items![0]);
    expect(tryItem({ ...PLAN, guided: { title: "g", steps: ["s"] }, independent: { title: "i", steps: ["s"] } })).toBeNull();
  });
});

describe("checkTry (CUR-8 flow: hint after one wrong try, answer after two)", () => {
  it("accepts the answer without its number sentence, any case or spacing", () => {
    expect(checkTry("7 (3 + 4 = 7)", " 7 ", 0)).toEqual({ correct: true, hint: false, shown: "7 (3 + 4 = 7)" });
    expect(checkTry("The koala is asleep.", "the koala is asleep", 0).correct).toBe(true);
    expect(checkTry("t-h-e-y", "they", 0).correct).toBe(true);
  });

  it("negative: a wrong first try gets a hint and no answer", () => {
    expect(checkTry("7 (3 + 4 = 7)", "8", 0)).toEqual({ correct: false, hint: true, shown: null });
  });

  it("a second wrong try shows the answer", () => {
    expect(checkTry("7 (3 + 4 = 7)", "8", 1)).toEqual({ correct: false, hint: false, shown: "7 (3 + 4 = 7)" });
  });

  it("edge: an answer a computer can't judge is shown to compare against", () => {
    expect(checkTry("any sensible answer from the story", "she waters it", 0)).toEqual({ correct: null, hint: false, shown: "any sensible answer from the story" });
    expect(checkTry("Smallest first: 98, 102, 120", "98 102 120", 0).correct).toBeNull();
    expect(checkTry("? (What time is lunch?)", "?", 0).correct).toBeNull();
  });
});
