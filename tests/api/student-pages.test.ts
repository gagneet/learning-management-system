// @featuretrace:student-pages — Pure shaping for the student list/detail pages: sessions by day, join window, homework tabs,
// help pictures, goals by tier, catch-up rows, the level lesson map.
// Layer: test
// Related: lib/student-pages.ts
import {
  JOIN_LEAD_MINUTES,
  PLACE_LABEL,
  HELP_PICTURES,
  canCreateGoals,
  catchUpRows,
  goalRows,
  homeworkTab,
  homeworkTabCounts,
  joinOpen,
  lessonMap,
  nextExerciseId,
  pastAttendance,
  placeOf,
  promotionText,
  sessionDays,
  studentJoin,
} from "@/lib/student-pages";

const TZ = "Australia/Sydney";
// Wed 2 Dec 2026, 15:00 in Sydney (AEDT, UTC+11).
const NOW = new Date("2026-12-02T04:00:00Z");
const min = (n: number) => new Date(NOW.getTime() + n * 60_000);

describe("joinOpen — the Join button shows only from 5 minutes before the start", () => {
  const s = (startsIn: number, status: "SCHEDULED" | "LIVE" | "COMPLETED" | "CANCELLED" = "SCHEDULED", duration: number | null = 60) => ({
    status, startTime: min(startsIn), endTime: null, duration,
  });
  it("positive: 5 minutes before, during, and when live", () => {
    expect(JOIN_LEAD_MINUTES).toBe(5);
    expect(joinOpen(s(5), NOW)).toBe(true);
    expect(joinOpen(s(-30), NOW)).toBe(true);
    expect(joinOpen(s(120, "LIVE"), NOW)).toBe(true);
  });
  it("negative: 6 minutes before, after the end, cancelled or completed", () => {
    expect(joinOpen(s(6), NOW)).toBe(false);
    expect(joinOpen(s(-61), NOW)).toBe(false);
    expect(joinOpen(s(0, "CANCELLED"), NOW)).toBe(false);
    expect(joinOpen(s(0, "COMPLETED"), NOW)).toBe(false);
  });
  it("edge: an explicit end time wins over the duration", () => {
    expect(joinOpen({ status: "SCHEDULED", startTime: min(-30), endTime: min(-1), duration: 60 }, NOW)).toBe(false);
  });
});

describe("studentJoin — the Join button never leads to a dead end", () => {
  const s = (over: Partial<Parameters<typeof studentJoin>[0]> = {}) => ({
    id: "s1", status: "LIVE" as const, sessionMode: "HYBRID" as const, videoRoomUrl: null, meetingLink: null, ...over,
  });
  it("positive: the in-built room once the tutor has opened it", () => {
    expect(studentJoin(s({ videoRoomUrl: "https://x.daily.co/r" }), true)).toEqual({ href: "/dashboard/tutor/sessions/s1/video", external: false, label: "Join live video" });
    expect(studentJoin(s({ status: "SCHEDULED", videoRoomUrl: "https://x.daily.co/r" }), true)?.label).toBe("Join video");
  });
  it("positive: no room yet → the centre's meeting link (Teams/Zoom), in a new tab", () => {
    expect(studentJoin(s({ meetingLink: "https://teams.example/m" }), true)).toEqual({ href: "https://teams.example/m", external: true, label: "Join now" });
  });
  it("edge: online with neither a room nor a link → the student's own session page, not the tutor's video page", () => {
    expect(studentJoin(s({ sessionMode: "ONLINE" }), true)).toEqual({ href: "/dashboard/student/session/s1", external: false, label: "Open my session" });
  });
  it("negative: join window closed, or an in-room session with no link", () => {
    expect(studentJoin(s({ videoRoomUrl: "https://x.daily.co/r" }), false)).toBeNull();
    expect(studentJoin(s({ sessionMode: "PHYSICAL" }), true)).toBeNull();
  });
});

describe("placeOf — in-room or online chip", () => {
  it("maps each session mode to a word", () => {
    expect(PLACE_LABEL[placeOf("PHYSICAL")]).toBe("In room");
    expect(PLACE_LABEL[placeOf("ONLINE")]).toBe("Online");
    expect(PLACE_LABEL[placeOf("HYBRID")]).toBe("In room or online");
  });
});

describe("sessionDays — upcoming sessions grouped by the centre's calendar day", () => {
  it("groups in order with Today / Tomorrow / weekday labels", () => {
    const rows = [
      { id: "a", startTime: new Date("2026-12-02T06:00:00Z") }, // today 17:00
      { id: "b", startTime: new Date("2026-12-02T13:30:00Z") }, // tomorrow 00:30 Sydney
      { id: "c", startTime: new Date("2026-12-03T22:00:00Z") }, // Fri 4 Dec 09:00
    ];
    const days = sessionDays(rows, NOW, TZ);
    expect(days.map((d) => d.label)).toEqual(["Today", "Tomorrow", "Friday 4 December"]);
    expect(days.map((d) => d.items.map((i) => i.id))).toEqual([["a"], ["b"], ["c"]]);
  });
  it("edge: no sessions → no groups", () => {
    expect(sessionDays([], NOW, TZ)).toEqual([]);
  });
});

describe("homework tabs: To do and Marked", () => {
  it("?status=GRADED (and RETURNED) is Marked; anything else, junk included, is To do", () => {
    expect(homeworkTab("GRADED")).toBe("marked");
    expect(homeworkTab("RETURNED")).toBe("marked");
    expect(homeworkTab(undefined)).toBe("todo");
    expect(homeworkTab("DROP")).toBe("todo");
    expect(homeworkTab("SUBMITTED")).toBe("todo");
  });
  it("counts each tab", () => {
    expect(homeworkTabCounts([{ status: "GRADED" }, { status: "RETURNED" }, { status: "NOT_STARTED" }, { status: "SUBMITTED" }])).toEqual({ todo: 2, marked: 2 });
  });
  it("opens the first unfinished exercise, else the first one", () => {
    const hw = (done: boolean[]) => ({ exercise: { id: "main" }, exercises: done.map((d, i) => ({ exerciseId: `e${i}`, isCompleted: d })) });
    expect(nextExerciseId(hw([true, false, false]))).toBe("e1");
    expect(nextExerciseId(hw([true, true]))).toBe("e0");
    expect(nextExerciseId(hw([]))).toBe("main");
  });
});

describe("HELP_PICTURES — ages 5–8 pick a picture instead of typing", () => {
  it("each picture has a short label and the message the tutor sees", () => {
    expect(HELP_PICTURES.length).toBeGreaterThanOrEqual(3);
    for (const p of HELP_PICTURES) {
      expect(p.label.length).toBeLessThanOrEqual(24);
      expect(p.message.length).toBeGreaterThan(0);
    }
    expect(new Set(HELP_PICTURES.map((p) => p.id)).size).toBe(HELP_PICTURES.length);
  });
});

describe("goals by age", () => {
  it("only ages 14+ create their own goals", () => {
    expect(canCreateGoals("tier3")).toBe(true);
    expect(canCreateGoals("tier2")).toBe(false);
    expect(canCreateGoals("tier1")).toBe(false);
  });
  it("goal rows: open first by target date, then achieved; due words in the centre's zone", () => {
    const rows = goalRows(
      [
        { id: "done", goalText: "Read a chapter book", category: "ACADEMIC", targetDate: null, isAchieved: true, achievedAt: new Date("2026-11-20T00:00:00Z") },
        { id: "late", goalText: "Times tables to 12", category: null, targetDate: new Date("2026-11-30T00:00:00Z"), isAchieved: false, achievedAt: null },
        { id: "later", goalText: "Spelling list", category: "SKILL", targetDate: new Date("2026-12-20T00:00:00Z"), isAchieved: false, achievedAt: null },
        { id: "none", goalText: "Neat handwriting", category: "PERSONAL", targetDate: null, isAchieved: false, achievedAt: null },
      ],
      NOW,
      TZ,
    );
    expect(rows.map((r) => r.id)).toEqual(["late", "later", "none", "done"]);
    expect(rows[0]).toMatchObject({ dueText: "Target date passed", tone: "soon" });
    expect(rows[1].dueText).toBe("By 20 Dec");
    expect(rows[2].dueText).toBeNull();
    expect(rows[3]).toMatchObject({ achieved: true, dueText: "Achieved 20 Nov" });
  });
});

describe("catchUpRows — repair your week", () => {
  const c = (id: string, status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE", due: string, missed = "2026-11-25T06:00:00Z") => ({
    id, status, dueDate: new Date(due), completedAt: status === "COMPLETED" ? new Date("2026-11-28T00:00:00Z") : null,
    session: { title: `Lesson ${id}`, startTime: new Date(missed) },
  });
  it("open work first (soonest due), finished last; a past due date reads as late even before the nightly job", () => {
    const rows = catchUpRows([c("done", "COMPLETED", "2026-12-01T00:00:00Z"), c("soon", "PENDING", "2026-12-03T00:00:00Z"), c("late", "PENDING", "2026-12-01T00:00:00Z")], NOW, TZ);
    expect(rows.map((r) => r.id)).toEqual(["late", "soon", "done"]);
    expect(rows[0]).toMatchObject({ state: "late", stateLabel: "Past due" });
    expect(rows[1]).toMatchObject({ state: "todo", stateLabel: "To do", dueText: "Due tomorrow" });
    expect(rows[2]).toMatchObject({ state: "done", stateLabel: "Done", dueText: "Done 28 Nov" });
  });
  it("started work says so; missed date is shown", () => {
    const [r] = catchUpRows([c("s", "IN_PROGRESS", "2026-12-08T00:00:00Z")], NOW, TZ);
    expect(r).toMatchObject({ state: "started", stateLabel: "Started", missedText: "Missed Wed 25 Nov" });
  });
});

describe("lessonMap — the level's lessons as a path", () => {
  const lessons = [1, 2, 3, 4].map((n) => ({ id: `l${n}`, lessonNumber: n, title: `Lesson ${n}` }));
  const c = (lessonId: string, status: string, pct: number | null = 90) => ({ lessonId, status, percentageScore: pct, score: pct, maxScore: 100 });
  it("mastered lessons are done, submitted ones wait, sent back needs another go, the first other one is next", () => {
    const map = lessonMap(lessons, [c("l1", "MARKED"), c("l2", "SUBMITTED"), c("l3", "NEEDS_REVISION")], 80);
    expect(map.map((l) => l.state)).toEqual(["done", "waiting", "again", "next"]);
  });
  it("R2-1: marked below the pass mark needs another go, not mastered", () => {
    expect(lessonMap(lessons, [c("l1", "MARKED", 57)], 80)[0].state).toBe("again");
  });
  it("edge: nothing started → lesson 1 is next; all mastered → none is next", () => {
    expect(lessonMap(lessons, [], 80).map((l) => l.state)).toEqual(["next", "todo", "todo", "todo"]);
    expect(lessonMap(lessons, lessons.map((l) => c(l.id, "MARKED")), 80).every((l) => l.state === "done")).toBe(true);
  });
});

describe("promotionText", () => {
  it("says what comes next, and how the last test went", () => {
    expect(promotionText({ promotionNext: false, nextText: "3 lessons, then the promotion test" }, null)).toBe("3 lessons, then the promotion test");
    expect(promotionText({ promotionNext: true, nextText: "Promotion test next" }, null)).toBe("Promotion test next · ask your tutor for the date");
    expect(promotionText({ promotionNext: true, nextText: "Promotion test next" }, "PENDING")).toBe("Promotion test done · waiting for marking");
    expect(promotionText({ promotionNext: false, nextText: "25 lessons, then the promotion test" }, "PROMOTED")).toBe("25 lessons, then the promotion test · you passed your last test");
  });
});

describe("pastAttendance (WF-5)", () => {
  it("a past session nobody started is waiting for the centre, not \"Not marked\"", () => {
    expect(pastAttendance("SCHEDULED", undefined)).toBe("Waiting for the centre to confirm");
    expect(pastAttendance("SCHEDULED", "PENDING")).toBe("Waiting for the centre to confirm");
    expect(pastAttendance("SCHEDULED", "ABSENT")).toBe("Absent");
  });
  it("otherwise attendance in words, cancelled first", () => {
    expect(pastAttendance("COMPLETED", "PRESENT")).toBe("Present");
    expect(pastAttendance("COMPLETED", "LATE")).toBe("Late");
    expect(pastAttendance("COMPLETED", undefined)).toBe("Not marked");
    expect(pastAttendance("CANCELLED", "PRESENT")).toBe("Cancelled");
  });
});
