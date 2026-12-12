// @featuretrace:student-home — Pure shaping for the three student homes: plan steps, homework rows, levels, weekly run, chart.
// Layer: test
// Related: lib/student-home.ts
//          components/student-home/*
import {
  focusSession,
  homeworkRows,
  levelChart,
  pathWindow,
  planSteps,
  subjectLevels,
  vsYear,
  weeklyRun,
  youngSteps,
  dueThisWeek,
  relativeDay,
} from "@/lib/student-home";

const TZ = "Australia/Sydney";
// Wed 2 Dec 2026, 15:00 in Sydney (AEDT, UTC+11).
const NOW = new Date("2026-12-02T04:00:00Z");

describe("focusSession", () => {
  const s = (id: string, startIso: string, status: "SCHEDULED" | "LIVE" | "COMPLETED" = "SCHEDULED", duration: number | null = 60) => ({
    id, status, startTime: new Date(startIso), endTime: null, duration,
  });
  it("a live session wins", () => {
    expect(focusSession([s("a", "2026-12-02T05:00:00Z"), s("b", "2026-12-01T23:00:00Z", "LIVE")], NOW)?.id).toBe("b");
  });
  it("otherwise the first one that has not ended yet", () => {
    expect(focusSession([s("past", "2026-12-01T23:00:00Z"), s("next", "2026-12-02T06:00:00Z")], NOW)?.id).toBe("next");
  });
  it("all over: the last one of the day (its plan shows what was done)", () => {
    expect(focusSession([s("a", "2026-12-01T22:00:00Z"), s("b", "2026-12-01T23:00:00Z")], NOW)?.id).toBe("b");
  });
  it("no sessions → null", () => {
    expect(focusSession([], NOW)).toBeNull();
  });
});

describe("planSteps", () => {
  const items = [
    { id: "1", order: 0, kind: "COMPUTER" as const, title: "Warm-up", plannedMinutes: 5, status: "DONE" as const, exerciseId: "ex1" },
    { id: "2", order: 1, kind: "COMPUTER" as const, title: "Fractions", plannedMinutes: 15, status: "TODO" as const, exerciseId: "ex2" },
    { id: "3", order: 2, kind: "WRITTEN" as const, title: "Worksheet", plannedMinutes: 15, status: "TODO" as const, exerciseId: null },
  ];
  it("marks done, the current step and the rest; Continue goes to the current exercise", () => {
    const p = planSteps(items, { sessionId: "s1", enrollmentId: "e1" });
    expect(p.steps.map((x) => x.state)).toEqual(["done", "now", "todo"]);
    expect(p.doneCount).toBe(1);
    expect(p.continueHref).toBe("/dashboard/student/exercises/ex2?enrollment=e1");
    expect(p.continueTitle).toBe("Fractions");
  });
  it("a non-computer current step continues in the session page", () => {
    const p = planSteps([{ ...items[2], status: "IN_PROGRESS" as const }], { sessionId: "s1", enrollmentId: "e1" });
    expect(p.continueHref).toBe("/dashboard/student/session/s1");
  });
  it("everything done: no Continue", () => {
    const p = planSteps(items.map((i) => ({ ...i, status: "DONE" as const })), { sessionId: "s1", enrollmentId: "e1" });
    expect(p.continueHref).toBeNull();
    expect(p.doneCount).toBe(3);
  });
});

describe("youngSteps", () => {
  it("three cards around the current step: done / now / on paper", () => {
    const steps = [
      { id: "1", title: "Listen", kind: "COMPUTER" as const, minutes: 5, state: "done" as const },
      { id: "2", title: "Sound game", kind: "COMPUTER" as const, minutes: 10, state: "now" as const },
      { id: "3", title: "Draw", kind: "WRITTEN" as const, minutes: 10, state: "todo" as const },
      { id: "4", title: "Talk", kind: "TUTOR_LED" as const, minutes: 10, state: "todo" as const },
    ];
    expect(youngSteps(steps).map((s) => s.look)).toEqual(["done", "now", "paper"]);
  });
  it("starts at the beginning when nothing is done", () => {
    const steps = [
      { id: "1", title: "A", kind: "TUTOR_LED" as const, minutes: 5, state: "now" as const },
      { id: "2", title: "B", kind: "COMPUTER" as const, minutes: 5, state: "todo" as const },
    ];
    expect(youngSteps(steps).map((s) => s.look)).toEqual(["tutor", "later"]); // R2-9: a tutor-led step is never "Now" (no Start button)
  });
});

describe("homeworkRows", () => {
  const hw = (over: Partial<Parameters<typeof homeworkRows>[0][number]>) => ({
    id: "h", status: "NOT_STARTED" as const, dueDate: new Date("2026-12-04T03:00:00Z"), totalScore: null, totalMaxScore: 0,
    exercise: { id: "ex", title: "Fractions set" }, course: null, assignedBy: { name: "Ms Priya" }, exercises: [], ...over,
  });
  it("progress from the exercise list and a due day in the centre's zone", () => {
    const [r] = homeworkRows([hw({ status: "IN_PROGRESS", exercises: [{ isCompleted: true }, { isCompleted: true }, { isCompleted: false }] })], NOW, TZ);
    expect(r.progressText).toBe("2 of 3 done");
    expect(r.pct).toBe(67);
    expect(r.dueText).toBe("Due Friday");
    expect(r.href).toBe("/dashboard/student/exercises/ex?homework=h");
  });
  it("tomorrow is called tomorrow and flagged soon; marked work shows the score", () => {
    const rows = homeworkRows(
      [hw({ id: "a", dueDate: new Date("2026-12-03T01:00:00Z") }), hw({ id: "b", status: "GRADED", totalScore: 9, totalMaxScore: 10 })],
      NOW,
      TZ,
    );
    expect(rows[0]).toMatchObject({ id: "a", dueText: "Due tomorrow", tone: "soon", progressText: "Not started" });
    expect(rows[1]).toMatchObject({ id: "b", dueText: "Feedback ready", tone: "done", progressText: "9 / 10", pct: 100 });
  });
  it("open work comes before handed-in work", () => {
    const rows = homeworkRows([hw({ id: "done", status: "SUBMITTED" }), hw({ id: "open" })], NOW, TZ);
    expect(rows.map((r) => r.id)).toEqual(["open", "done"]);
  });
  it("overdue work says so", () => {
    expect(homeworkRows([hw({ dueDate: new Date("2026-11-30T01:00:00Z") })], NOW, TZ)[0]).toMatchObject({ dueText: "Overdue", tone: "soon" });
  });
});

describe("dueThisWeek", () => {
  it("counts open work due in the next 7 days and names the soonest", () => {
    const base = { totalScore: null, totalMaxScore: 0, exercise: { id: "x", title: "Essay plan" }, course: null, assignedBy: null, exercises: [] };
    const d = dueThisWeek(
      [
        { ...base, id: "1", status: "NOT_STARTED" as const, dueDate: new Date("2026-12-03T01:00:00Z") },
        { ...base, id: "2", status: "IN_PROGRESS" as const, dueDate: new Date("2026-12-07T01:00:00Z") },
        { ...base, id: "3", status: "GRADED" as const, dueDate: new Date("2026-12-04T01:00:00Z") },
        { ...base, id: "4", status: "NOT_STARTED" as const, dueDate: new Date("2026-12-20T01:00:00Z") },
      ],
      NOW,
      TZ,
    );
    expect(d).toEqual({ count: 2, soonest: "Due tomorrow: Essay plan" });
  });
});

describe("levels", () => {
  const dob = new Date("2016-06-15T00:00:00Z"); // 10.5 on NOW
  const placement = (over: Partial<Parameters<typeof subjectLevels>[0][number]> = {}) => ({
    id: "p", subject: "MATHEMATICS" as const, lessonsCompleted: 4, lessonsRequired: 6, status: "ACTIVE", readyForPromotion: false,
    currentAge: { ageYear: 10, ageMonth: 1, australianYear: "Year 5" }, ...over,
  });
  it("R2-1: students see Year levels, lessons out of the level's own count and the promotion test as the next step", () => {
    const [m] = subjectLevels([placement()], dob, NOW, TZ);
    expect(m).toMatchObject({ subjectName: "Maths", yearLabel: "Year 5", done: 4, total: 6, promotionNext: false, nextText: "2 lessons, then the Level Test" });
  });
  it("every lesson of the level mastered, or a pending promotion, puts the test next; completions never exceed the level", () => {
    expect(subjectLevels([placement({ lessonsCompleted: 6 })], dob, NOW, TZ)[0]).toMatchObject({ done: 6, total: 6, promotionNext: true, nextText: "Level Test next" });
    const [m] = subjectLevels([placement({ status: "PROMOTION_PENDING", lessonsCompleted: 40 })], dob, NOW, TZ);
    expect(m).toMatchObject({ done: 6, promotionNext: true, nextText: "Level Test next" });
  });
  it("R2-1 negative: a level with no lessons never reads '0 of 0, ready'", () => {
    expect(subjectLevels([placement({ lessonsCompleted: 0, lessonsRequired: 0 })], dob, NOW, TZ)[0]).toMatchObject({ promotionNext: false, nextText: "No lessons at this level yet" });
  });
  it("vsYear compares the assessed level with the student's age", () => {
    expect(vsYear({ ageYear: 10, ageMonth: 1 }, dob, NOW, TZ)).toEqual({ text: "−0.5 yrs", tone: "behind" });
    expect(vsYear({ ageYear: 11, ageMonth: 1 }, dob, NOW, TZ)).toEqual({ text: "+0.5 yrs", tone: "ahead" });
    expect(vsYear({ ageYear: 10, ageMonth: 7 }, dob, NOW, TZ)).toEqual({ text: "at level", tone: "at" });
    expect(vsYear({ ageYear: 10, ageMonth: 7 }, null, NOW, TZ)).toBeNull();
  });
  it("pathWindow shows the 8 stones around where the child is", () => {
    expect(pathWindow(3, 25)).toEqual({ done: 3, total: 8 });
    expect(pathWindow(10, 25)).toEqual({ done: 2, total: 8 });
    expect(pathWindow(25, 25)).toEqual({ done: 8, total: 8 });
    expect(pathWindow(4, 6)).toEqual({ done: 4, total: 6 });
  });
});

describe("levelChart", () => {
  it("monthly assessed level (in Year units) against the dashed expected line", () => {
    const chart = levelChart(
      [
        { createdAt: new Date("2026-08-10T00:00:00Z"), toAge: { ageYear: 9, ageMonth: 7 } },
        { createdAt: new Date("2026-10-10T00:00:00Z"), toAge: { ageYear: 10, ageMonth: 1 } },
      ],
      new Date("2011-06-15T00:00:00Z"),
      NOW,
      TZ,
    );
    expect(chart?.xLabels).toEqual(["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);
    expect(chart?.level).toEqual([null, 4.5, 4.5, 5, 5, 5]);
    expect(chart?.expected.every((v) => v !== null && v > 10)).toBe(true);
  });
  it("no history → no chart", () => {
    expect(levelChart([], null, NOW, TZ)).toBeNull();
  });
});

describe("weeklyRun", () => {
  const rec = (daysAgo: number, status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED", catchUp: "COMPLETED" | "PENDING" | null = null) => ({
    status, sessionStart: new Date(NOW.getTime() - daysAgo * 86_400_000), catchUpStatus: catchUp,
  });
  it("attended weeks count, an absence repaired by a finished catch-up shows Fixed, others stay neutral", () => {
    const run = weeklyRun([rec(38, "PRESENT"), rec(30, "ABSENT", "COMPLETED"), rec(22, "ABSENT", "PENDING"), rec(9, "LATE"), rec(2, "PRESENT")], NOW);
    expect(run?.weeks.map((w) => w.state)).toEqual(["on", "fixed", "off", "off", "on", "on"]);
    expect(run?.count).toBe(4);
    expect(run?.weeks[1].label).toBe("Fixed");
  });
  it("no attendance in the window → nothing to show", () => {
    expect(weeklyRun([rec(80, "PRESENT")], NOW)).toBeNull();
  });
});

describe("relativeDay", () => {
  it("today / yesterday / weekday / date", () => {
    expect(relativeDay(new Date("2026-12-02T01:00:00Z"), NOW, TZ)).toBe("today");
    expect(relativeDay(new Date("2026-12-01T01:00:00Z"), NOW, TZ)).toBe("yesterday");
    expect(relativeDay(new Date("2026-11-29T01:00:00Z"), NOW, TZ)).toBe("Sunday");
    expect(relativeDay(new Date("2026-11-01T01:00:00Z"), NOW, TZ)).toBe("1 Nov");
  });
});
