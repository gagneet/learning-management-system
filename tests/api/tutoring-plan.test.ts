// @featuretrace:tutoring-plan — TC-5 rules: per-student plan generation, tutor-led staggering, item transitions.
// Layer: test
// Data flow: tests → lib/tutoring/plan.ts (global)
// Related: lib/tutoring/plan.ts
//          lib/tutoring/session-plan.ts
import {
  buildStudentPlan,
  canTransition,
  planWarnings,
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
    expect(tutorSlotMinutes(60, 5)).toBe(12);
    expect(tutorSlotMinutes(60, 25)).toBe(2);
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
