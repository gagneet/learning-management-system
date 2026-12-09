// @featuretrace:tutoring-plan — TC-5 rules: per-student plan generation, tutor-led staggering, item transitions.
// Layer: test
// Data flow: tests → lib/tutoring/plan.ts (global)
// Related: lib/tutoring/plan.ts
//          lib/tutoring/session-plan.ts
import {
  buildStudentPlan,
  canTransition,
  defaultPlanSubject,
  noLessonWarning,
  planWarnings,
  saysFinished,
  tutorSlotMinutes,
  type PlanItemDraft,
} from "@/lib/tutoring/plan";

const lesson = { id: "L7", title: "Fractions of a set", exerciseIds: ["x1", "x2"] };
const plansFor = (groupSize: number, lessonMinutes = 60): PlanItemDraft[][] =>
  Array.from({ length: groupSize }, (_, index) => buildStudentPlan({ index, groupSize, lessonMinutes, lesson }));
const tutorWindow = (plan: PlanItemDraft[]): [number, number] => {
  const t = plan.find((i) => i.kind === "TUTOR_LED");
  if (!t) throw new Error("no tutor-led item");
  return [t.startMinute, t.startMinute + t.plannedMinutes];
};

describe("tutorSlotMinutes", () => {
  it("splits the lesson between students, at most 20 minutes each", () => {
    expect(tutorSlotMinutes(60, 1)).toBe(20);
    expect(tutorSlotMinutes(60, 3)).toBe(20);
    expect(tutorSlotMinutes(60, 5)).toBe(10); // R2-13: whole five minutes (12 → 10)
    expect(tutorSlotMinutes(90, 12)).toBe(5); // was 7, which gave the seed's 14 / 7 / 69 plan
    expect(tutorSlotMinutes(60, 25)).toBe(2); // under five: kept, so tutor blocks still never overlap (and the plan warns)
  });
});

describe("R2-13: plan durations", () => {
  it("every block is a multiple of five minutes and the blocks sum to the session length", () => {
    for (const lessonMinutes of [30, 45, 60, 90]) {
      for (let size = 1; size <= Math.floor(lessonMinutes / 5); size++) {
        for (const plan of plansFor(size, lessonMinutes)) {
          expect(plan.every((i) => i.plannedMinutes % 5 === 0 && i.startMinute % 5 === 0), `${lessonMinutes}/${size}`).toBe(true);
          expect(plan.reduce((s, i) => s + i.plannedMinutes, 0)).toBe(lessonMinutes);
        }
      }
    }
  });
  it("edge: a 5-minute leftover is not split into 3 + 2", () => {
    const plan = buildStudentPlan({ index: 0, groupSize: 2, lessonMinutes: 10, lesson });
    expect(plan.map((i) => [i.kind, i.plannedMinutes])).toEqual([["TUTOR_LED", 5], ["COMPUTER", 5]]);
  });
});

describe("buildStudentPlan", () => {
  it("gives every student computer, tutor-led and written work filling the lesson", () => {
    for (const plan of plansFor(5)) {
      expect(new Set(plan.map((i) => i.kind))).toEqual(new Set(["COMPUTER", "TUTOR_LED", "WRITTEN"]));
      expect(plan.reduce((sum, i) => sum + i.plannedMinutes, 0)).toBe(60);
      expect(plan.map((i) => i.order)).toEqual(plan.map((_, n) => n + 1));
      // contiguous timeline
      plan.forEach((item, n) => n > 0 && expect(item.startMinute).toBe(plan[n - 1].startMinute + plan[n - 1].plannedMinutes));
    }
  });

  it("never schedules two students with the tutor at the same time", () => {
    for (const size of [1, 2, 3, 6, 7, 12, 25]) {
      const windows = plansFor(size).map(tutorWindow).sort((a, b) => a[0] - b[0]);
      windows.forEach((w, n) => n > 0 && expect(w[0]).toBeGreaterThanOrEqual(windows[n - 1][1]));
    }
  });

  it("builds the work from the student's current level lesson", () => {
    const plan = buildStudentPlan({ index: 0, groupSize: 3, lessonMinutes: 60, lesson });
    expect(plan.every((i) => i.ageLessonId === "L7")).toBe(true);
    expect(plan.find((i) => i.kind === "COMPUTER")?.exerciseId).toBe("x1");
    expect(plan.find((i) => i.kind === "TUTOR_LED")?.title).toContain("Fractions of a set");
  });

  it("still plans generic blocks when the student has no placement lesson", () => {
    const plan = buildStudentPlan({ index: 1, groupSize: 2, lessonMinutes: 45, lesson: null });
    expect(plan.map((i) => i.ageLessonId)).toEqual(plan.map(() => null));
    expect(plan.find((i) => i.kind === "COMPUTER")?.exerciseId).toBeNull();
    expect(plan.reduce((s, i) => s + i.plannedMinutes, 0)).toBe(45);
  });
});

describe("planWarnings", () => {
  it("warns when tutor time per student drops below 5 minutes", () => {
    expect(planWarnings(60, 6)).toEqual([]);
    expect(planWarnings(60, 13)).toEqual(["TUTOR_TIME_SHORT"]);
  });
});

describe("canTransition", () => {
  it("follows TODO → IN_PROGRESS → DONE, with skip and reopen", () => {
    expect(canTransition("TODO", "IN_PROGRESS")).toBe(true);
    expect(canTransition("IN_PROGRESS", "DONE")).toBe(true);
    expect(canTransition("TODO", "SKIPPED")).toBe(true);
    expect(canTransition("SKIPPED", "TODO")).toBe(true);
    expect(canTransition("DONE", "IN_PROGRESS")).toBe(true);
    expect(canTransition("DONE", "TODO")).toBe(false);
    expect(canTransition("TODO", "TODO")).toBe(false);
  });
});

describe("WF-7: planner default subject", () => {
  const p = (subject: string, lesson: boolean) => ({ subject, lesson: lesson ? { id: "l" } : null });
  it("keeps the most recent subject when it has a lesson", () => {
    expect(defaultPlanSubject([p("ENGLISH", true), p("MATHEMATICS", true)])).toBe("");
  });
  it("moves to the first subject with a lesson when the most recent has none", () => {
    expect(defaultPlanSubject([p("SCIENCE", false), p("MATHEMATICS", true)])).toBe("MATHEMATICS");
  });
  it("edge: no lessons anywhere, or not placed — most recent (the warning explains)", () => {
    expect(defaultPlanSubject([p("SCIENCE", false), p("STEM", false)])).toBe("");
    expect(defaultPlanSubject([])).toBe("");
  });
});

describe("WF-7b: planner flag for a subject with no lessons", () => {
  const name = (s: string): string => (s === "SCIENCE" ? "Science" : s === "STEM" ? "STEM" : "Maths");
  const at = (subject: string, has: boolean) => ({ subject, level: "9.01 · Year 4", lesson: has ? { id: subject } : null });
  it("names the subject and level when the planned subject has no lesson", () => {
    expect(noLessonWarning([at("STEM", false)], "", name)).toBe(
      "No STEM lessons at 9.01 · Year 4: the plan will have no lesson or exercise. Add content for this level.",
    );
  });
  it("says to pick another subject when one has a lesson", () => {
    expect(noLessonWarning([at("MATHEMATICS", true), at("STEM", false)], "STEM", name)).toBe(
      "No STEM lessons at 9.01 · Year 4: the plan will have no lesson or exercise. Pick another subject above or add content.",
    );
  });
  it("no warning when the planned subject has a lesson (most recent by default)", () => {
    expect(noLessonWarning([at("SCIENCE", true), at("STEM", false)], "", name)).toBeNull();
    expect(noLessonWarning([at("STEM", false), at("SCIENCE", true)], "SCIENCE", name)).toBeNull();
  });
  it("edge: a picked subject the student isn't placed in names that subject, not the most recent one", () => {
    expect(noLessonWarning([at("SCIENCE", false)], "STEM", name)).toBe(
      "Not placed in STEM: the plan will have no lesson or exercise. Pick another subject above.",
    );
  });
  it("edge: not placed in any subject", () => {
    expect(noLessonWarning([], "", name)).toBe("Not placed in a subject yet: the plan will be general practice with no lesson or exercise.");
  });
});

describe("WF-7: says finished", () => {
  const written = { kind: "WRITTEN" as const, status: "DONE" as const };
  it("written work the student finished with no photo", () => {
    expect(saysFinished(written, { hasPhoto: false, byStudent: true })).toBe(true);
  });
  it("not when there is a photo, the tutor finished it, or it isn't done or written", () => {
    expect(saysFinished(written, { hasPhoto: true, byStudent: true })).toBe(false);
    expect(saysFinished(written, { hasPhoto: false, byStudent: false })).toBe(false);
    expect(saysFinished({ kind: "WRITTEN", status: "IN_PROGRESS" }, { hasPhoto: false, byStudent: true })).toBe(false);
    expect(saysFinished({ kind: "TUTOR_LED", status: "DONE" }, { hasPhoto: false, byStudent: true })).toBe(false);
  });
});
