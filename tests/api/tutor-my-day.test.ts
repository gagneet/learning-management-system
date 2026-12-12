// @featuretrace:tutor-my-day — My Day view rules: greeting, date, session rows, stat deltas, level-vs-age and weekly load.
// Layer: test
// Related: lib/tutoring/my-day.ts
//          app/dashboard/tutor/_home/MyDayView.tsx
//          lib/academic/tutor-actions.ts
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  clock,
  dateEyebrow,
  firstName,
  greeting,
  lessonLine,
  levelGapRows,
  sessionCta,
  sessionMode,
  sessionPhase,
  sessionStatusLabel,
  sessionsDelta,
  shortAge,
  waitWords,
  weekLoad,
  weekRangeInZone,
} from "@/lib/tutoring/my-day";
import { MyDayView, type MyDayViewProps } from "@/app/dashboard/tutor/_home/MyDayView";

const TZ = "Australia/Sydney";
// 2026-12-02 16:42 in Sydney (UTC+11).
const now = new Date("2026-12-02T05:42:00Z");
const at = (hhmm: string): Date => new Date(`2026-12-02T${hhmm}:00+11:00`);

describe("greeting and date", () => {
  it("greets by the centre's hour", () => {
    expect(greeting(now, TZ)).toBe("Good afternoon");
    expect(greeting(at("08:00"), TZ)).toBe("Good morning");
    expect(greeting(at("18:30"), TZ)).toBe("Good evening");
  });
  it("names the day in the centre's timezone", () => {
    expect(dateEyebrow(now, TZ)).toBe("Wednesday 2 December");
    // 23:30 UTC on the 1st is already the 2nd in Sydney.
    expect(dateEyebrow(new Date("2026-12-01T23:30:00Z"), TZ)).toBe("Wednesday 2 December");
  });
  it("uses the first name", () => {
    expect(firstName("Priya Sharma")).toBe("Priya");
    expect(firstName("  ")).toBe("");
  });
  it("formats a clock time in the zone", () => {
    expect(clock(at("18:00"), TZ)).toBe("6:00 pm");
  });
});

describe("session rows", () => {
  const live = { id: "s1", status: "LIVE" as const, startTime: at("16:00"), endTime: at("17:30") };
  const done = { id: "s2", status: "COMPLETED" as const, startTime: at("15:00"), endTime: at("15:45") };
  const next = { id: "s3", status: "SCHEDULED" as const, startTime: at("18:00"), endTime: at("19:00") };
  const late = { id: "s4", status: "SCHEDULED" as const, startTime: at("16:30"), endTime: null };

  it("labels each phase in words", () => {
    expect(sessionStatusLabel(live, now)).toBe("Live · 42 min");
    expect(sessionStatusLabel(done, now)).toBe("Completed");
    expect(sessionStatusLabel(next, now)).toBe("In 1 h 18 m");
    expect(sessionStatusLabel({ ...next, startTime: at("17:00") }, now)).toBe("In 18 min");
    expect(sessionStatusLabel(late, now)).toBe("Due now · not started");
    expect(sessionStatusLabel({ ...next, status: "CANCELLED" }, now)).toBe("Cancelled");
    expect(sessionPhase(late)).toBe("upcoming");
  });
  it("the live session opens the console; others open the session page", () => {
    expect(sessionCta(live)).toEqual({ label: "Open console", href: "/dashboard/tutor/sessions/s1/live", primary: true });
    expect(sessionCta(next)).toEqual({ label: "Review plans", href: "/dashboard/tutor/sessions/s3", primary: false });
    expect(sessionCta(done).label).toBe("Open session");
  });
  it("names the mode and the room", () => {
    expect(sessionMode("PHYSICAL", "Room 2")).toEqual({ kind: "room", label: "In room · Room 2" });
    expect(sessionMode("HYBRID", "Room 2")).toEqual({ kind: "hybrid", label: "Hybrid · Room 2 + online" });
    expect(sessionMode("HYBRID", null)).toEqual({ kind: "hybrid", label: "Hybrid" });
    expect(sessionMode("ONLINE", "ignored")).toEqual({ kind: "online", label: "Online" });
  });
  it("sums the day up for the stat tile", () => {
    expect(sessionsDelta([done, live, next], now, TZ)).toBe("1 live now · next at 6:00 pm");
    expect(sessionsDelta([done], now, TZ)).toBe("All finished");
    // Due now and still inside its time: not started yet. Past its end and never started: say that instead.
    expect(sessionsDelta([done, late], now, TZ)).toBe("Not started yet");
    const missed = { id: "s5", status: "SCHEDULED" as const, startTime: at("10:00"), endTime: at("11:00") };
    expect(sessionsDelta([done, missed], now, TZ)).toBe("1 ended without starting");
    expect(sessionsDelta([missed, { ...missed, id: "s6" }], now, TZ)).toBe("2 ended without starting");
    expect(sessionsDelta([missed, late], now, TZ)).toBe("Not started yet");
    expect(sessionsDelta([], now, TZ)).toBeNull();
  });
});

describe("waits and ages", () => {
  it("short ages for list rows", () => {
    expect(shortAge(30_000)).toBe("<1m");
    expect(shortAge(4 * 60_000)).toBe("4m");
    expect(shortAge(20 * 3_600_000)).toBe("20h");
    expect(shortAge(3 * 86_400_000)).toBe("3d");
  });
  it("wait words for the help tile", () => {
    expect(waitWords(4 * 60_000)).toBe("4 min");
    expect(waitWords(2 * 3_600_000)).toBe("2 h");
  });
  it("describes a level lesson", () => {
    expect(lessonLine({ lessonNumber: 4, title: "Multiplying decimals" }, "7.2")).toBe("L7.2 · Lesson 4 · Multiplying decimals");
    expect(lessonLine({ lessonNumber: 4, title: "Multiplying decimals" }, null)).toBe("Lesson 4 · Multiplying decimals");
  });
});

describe("week range", () => {
  it("runs Monday 00:00 to the next Monday in the centre's zone", () => {
    const { start, end } = weekRangeInZone(now, TZ);
    expect(start.toISOString()).toBe("2026-11-29T13:00:00.000Z"); // Mon 30 Nov 00:00 AEDT
    expect(end.toISOString()).toBe("2026-12-06T13:00:00.000Z");
  });
  it("a Sunday belongs to the week that started the Monday before", () => {
    const { start } = weekRangeInZone(new Date("2026-12-06T02:00:00Z"), TZ); // Sun 6 Dec, 1 pm
    expect(start.toISOString()).toBe("2026-11-29T13:00:00.000Z");
  });
});

describe("charts", () => {
  it("level vs age: assessment age minus actual age, most behind first, students without a birth date skipped", () => {
    const rows = levelGapRows(
      [
        { name: "Ava Singh", dateOfBirth: new Date("2018-12-02T00:00:00Z"), ageYear: 8, ageMonth: 6 },
        { name: "Leo Martin", dateOfBirth: new Date("2016-12-02T00:00:00Z"), ageYear: 8, ageMonth: 8 },
        { name: "No Dob", dateOfBirth: null, ageYear: 8, ageMonth: 1 },
      ],
      new Date("2026-12-02T00:00:00Z"),
      TZ,
    );
    expect(rows).toEqual([
      { label: "Leo Martin", value: -1.3 },
      { label: "Ava Singh", value: 0.5 },
    ]);
  });
  it("limits to the requested number of rows", () => {
    const many = Array.from({ length: 14 }, (_, i) => ({ name: `S${i}`, dateOfBirth: new Date("2018-01-01"), ageYear: 7, ageMonth: i % 12 }));
    expect(levelGapRows(many, now, TZ, 10)).toHaveLength(10);
  });
  it("weekly load: one bar per session in time order, labelled by weekday in the zone", () => {
    expect(
      weekLoad(
        [
          { startTime: new Date("2026-12-02T05:00:00Z"), students: 14 },
          { startTime: new Date("2026-11-30T05:00:00Z"), students: 5 },
          // 23:00 UTC Tuesday = Wednesday 10:00 in Sydney
          { startTime: new Date("2026-12-01T23:00:00Z"), students: 4 },
        ],
        TZ,
      ),
    ).toEqual([
      { label: "Mon", value: 5 },
      { label: "Wed", value: 4 },
      { label: "Wed", value: 14 },
    ]);
  });
});

describe("MyDayView", () => {
  const base: MyDayViewProps = {
    now,
    timeZone: TZ,
    tutorName: "Priya Sharma",
    data: {
      todaySessions: [
        { id: "s1", title: "Year 3–6 Maths", status: "LIVE", startTime: at("16:00"), endTime: at("17:30"), sessionMode: "HYBRID", physicalLocation: "Room 2", studentEnrollments: Array.from({ length: 8 }, () => ({})) },
      ],
      helpRequests: [
        { id: "h1", createdAt: new Date(now.getTime() - 4 * 60_000), message: "I don't get carrying the 1", student: { name: "Aarav Patel" }, exercise: null, session: { title: "Year 3–6 Maths" } },
      ],
      stats: { sessionsToday: 1, activeHelpRequests: 1, pendingMarking: 1, markingPastSla: 1, studentsNeedingAttention: 2, totalStudents: 31 },
      levelGaps: [{ label: "Leo Martin", value: -1.3 }],
      weekLoad: [{ label: "Mon", value: 5 }, { label: "Wed", value: 8 }],
    },
    toMark: [{ id: "c1", completedAt: new Date(now.getTime() - 3 * 86_400_000), student: { name: "Ella Moore" }, lesson: { lessonNumber: 4, title: "Decimals", subject: "MATHEMATICS" }, placement: { currentAge: { displayLabel: "7.2" } } }],
  };
  const html = renderToStaticMarkup(h(MyDayView, base));

  it("has one h1 with the greeting and the date eyebrow", () => {
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("Good afternoon, Priya");
    expect(html).toContain("Wednesday 2 December");
  });
  it("the four tiles are links to their lists, with deltas", () => {
    expect(html).toMatch(/aria-label="Today at a glance"/);
    for (const [label, href] of [
      ["Sessions today", "/dashboard/tutor/my-day"],
      ["Help requests", "/dashboard/tutor/help"],
      ["To mark", "/dashboard/tutor/marking"],
      ["Need attention", "/dashboard/tutor/students"],
    ]) {
      expect(html).toContain(`href="${href}">${label}</a>`);
    }
    expect(html).toContain("1 live now");
    expect(html).toContain("Longest waiting 4 min");
    expect(html).toContain("1 past 48 h");
    expect(html).toContain("of 31 students");
  });
  it("the live session row opens the console and shows its seats", () => {
    expect(html).toContain('id="todays-sessions"');
    expect(html).toContain('href="/dashboard/tutor/sessions/s1/live"');
    expect(html).toContain("Live · 42 min");
    expect(html).toContain("8 students, 2 above the recommended 6");
  });
  it("Home shows only what's up next and links to Today's Sessions for the whole day", () => {
    expect(html).toContain(">Up next</h2>");
    expect(html).toMatch(/href="\/dashboard\/tutor\/my-day"[^>]*>Today&#x27;s sessions \(1\)/);
  });
  it("each help request is a list item linking to its detail page", () => {
    expect(html).toContain('id="help-requests"');
    expect(html).toMatch(/<li[^>]*><a[^>]*href="\/dashboard\/tutor\/help\/h1"/);
    expect(html).toContain("Aarav Patel");
  });
  it("lessons to mark show the subject and age", () => {
    expect(html).toContain("Ella Moore");
    expect(html).toContain("L7.2 · Lesson 4 · Decimals");
    expect(html).toContain(">Maths<");
    expect(html).toContain("3d");
  });
  it("charts carry a data table", () => {
    expect(html).toContain("My students: level vs age");
    expect(html).toContain("Students per session");
    expect(html).toContain("ideal ≤ 6");
  });
  it("empty lists say so in one sentence", () => {
    const empty = renderToStaticMarkup(
      h(MyDayView, { ...base, toMark: [], data: { ...base.data, todaySessions: [], helpRequests: [], levelGaps: [], weekLoad: [] } }),
    );
    expect(empty).toContain("No sessions today.");
    expect(empty).toContain("No one is waiting for help.");
    expect(empty).toContain("Nothing waiting to be marked.");
  });
});
