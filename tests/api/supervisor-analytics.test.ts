// @featuretrace:supervisor-analytics — Centre overview shaping: period ranges, deltas, chart rows, backlog, at-risk.
// Layer: test
// Related: lib/supervisor-analytics.ts
//          app/dashboard/supervisor/SupervisorAnalyticsView.tsx
import {
  attendanceRate,
  attendanceWeeks,
  compactAud,
  countDelta,
  expectedYear,
  markingBacklog,
  mergeRisk,
  parsePeriod,
  percentDelta,
  periodRanges,
  pointsDelta,
  progressByYear,
  subjectWord,
  revenueBuckets,
  sumIntoBuckets,
  tutorUtilisation,
} from "@/lib/supervisor-analytics";

const TZ = "Australia/Sydney";
// Wed 2 Dec 2026, 10:00 in Sydney (AEDT, UTC+11)
const NOW = new Date("2026-12-01T23:00:00Z");
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

describe("parsePeriod", () => {
  it("accepts week, term and year; anything else is term", () => {
    expect(parsePeriod("week")).toBe("week");
    expect(parsePeriod("year")).toBe("year");
    expect(parsePeriod("term")).toBe("term");
    expect(parsePeriod("month")).toBe("term");
    expect(parsePeriod(undefined)).toBe("term");
    expect(parsePeriod(["week"])).toBe("term");
  });
});

describe("periodRanges", () => {
  it("term = the calendar quarter in centre time, compared with the same elapsed time last term", () => {
    const r = periodRanges("term", NOW, TZ);
    expect(r.label).toBe("Term 4");
    expect(r.vsLabel).toBe("vs Term 3");
    expect(r.current.start.toISOString()).toBe("2026-09-30T14:00:00.000Z"); // 1 Oct 00:00 AEST (+10)
    expect(r.current.end).toBe(NOW);
    expect(r.previous.start.toISOString()).toBe("2026-06-30T14:00:00.000Z"); // 1 Jul 00:00 AEST
    const elapsed = NOW.getTime() - r.current.start.getTime();
    expect(r.previous.end.getTime() - r.previous.start.getTime()).toBe(elapsed);
  });

  it("Term 1 compares with Term 4 of the previous year (negative month wraps correctly; review on #88)", () => {
    const feb = new Date("2026-02-10T01:00:00Z");
    const r = periodRanges("term", feb, TZ);
    expect(r.current.start.toISOString()).toBe("2025-12-31T13:00:00.000Z"); // 1 Jan 2026 00:00 AEDT (+11)
    expect(r.previous.start.toISOString()).toBe("2025-09-30T14:00:00.000Z"); // 1 Oct 2025 00:00 AEST (+10)
    expect(r.vsLabel).toBe("vs Term 4");
  });

  it("week starts on Monday in centre time", () => {
    const r = periodRanges("week", NOW, TZ);
    expect(r.current.start.toISOString()).toBe("2026-11-29T13:00:00.000Z"); // Mon 30 Nov 00:00 AEDT
    expect(r.label).toBe("Week of 30 Nov");
    expect(r.previous.start.toISOString()).toBe("2026-11-22T13:00:00.000Z");
    expect(r.vsLabel).toBe("vs last week");
  });

  it("year starts on 1 January; Term 1 compares with Term 4 of last year", () => {
    const y = periodRanges("year", NOW, TZ);
    expect(y.label).toBe("2026");
    expect(y.current.start.toISOString()).toBe("2025-12-31T13:00:00.000Z");
    const t1 = periodRanges("term", new Date("2026-02-10T00:00:00Z"), TZ);
    expect(t1.label).toBe("Term 1");
    expect(t1.vsLabel).toBe("vs Term 4");
    expect(t1.previous.start.toISOString()).toBe("2025-09-30T14:00:00.000Z");
  });

  it("the three periods give different ranges", () => {
    const starts = (["week", "term", "year"] as const).map((p) => periodRanges(p, NOW, TZ).current.start.getTime());
    expect(new Set(starts).size).toBe(3);
  });
});

describe("revenueBuckets + sumIntoBuckets", () => {
  it("term → 6 months ending this month; year → 12; week → 6 weeks", () => {
    const term = revenueBuckets("term", NOW, TZ);
    expect(term.map((b) => b.label)).toEqual(["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);
    expect(revenueBuckets("year", NOW, TZ)).toHaveLength(12);
    const week = revenueBuckets("week", NOW, TZ);
    expect(week).toHaveLength(6);
    expect(week[5].label).toBe("30 Nov");
  });

  it("sums by date, and clamps out-of-range dates to the edges only when asked", () => {
    const b = revenueBuckets("term", NOW, TZ);
    const items = [
      { at: new Date("2026-11-15T00:00:00Z"), amount: 100.1 },
      { at: new Date("2026-11-20T00:00:00Z"), amount: 50.2 },
      { at: new Date("2027-02-01T00:00:00Z"), amount: 10 },
      { at: new Date("2025-01-01T00:00:00Z"), amount: 5 },
    ];
    expect(sumIntoBuckets(b, items)).toEqual([0, 0, 0, 0, 150.3, 0]);
    expect(sumIntoBuckets(b, items, true)).toEqual([5, 0, 0, 0, 150.3, 10]);
  });
});

describe("progressByYear", () => {
  it("buckets each student once by their average gap, in their age-expected year group", () => {
    const dob = (years: number) => new Date(NOW.getTime() - years * 365.25 * DAY);
    const { rows, counted } = progressByYear(
      [
        { dob: dob(10.5), levels: [{ ageYear: 8, ageMonth: 1 }] }, // Year 5, gap ≈ −2.4 → behind2
        { dob: dob(10.2), levels: [{ ageYear: 10, ageMonth: 1 }, { ageYear: 11, ageMonth: 1 }] }, // avg gap ≈ +0.4 → within
        { dob: dob(7.1), levels: [{ ageYear: 9, ageMonth: 1 }] }, // Year 2, gap ≈ +2 → ahead
        { dob: null, levels: [{ ageYear: 9, ageMonth: 1 }] }, // no DOB: not counted
        { dob: dob(9), levels: [] }, // not placed: not counted
      ],
      NOW,
    );
    expect(counted).toBe(3);
    expect(rows.map((r) => r.label)).toEqual(["F–Year 2", "Year 5–6"]);
    expect(rows[0].values.ahead).toBe(1);
    expect(rows[1]).toMatchObject({ n: 2, values: { behind2: 1, behind1: 0, within: 1, ahead: 0 } });
  });

  it("expectedYear: age 5 is Foundation, 10 is Year 5, capped at Year 12", () => {
    expect(expectedYear(5.4)).toBe(0);
    expect(expectedYear(10.9)).toBe(5);
    expect(expectedYear(19)).toBe(12);
    expect(expectedYear(3)).toBe(0);
  });
});

describe("markingBacklog", () => {
  it("buckets by age and counts items past the 48 h SLA, and the most on one tutor", () => {
    const at = (h: number) => new Date(NOW.getTime() - h * HOUR);
    const b = markingBacklog(
      [
        { submittedAt: at(2), tutorId: "a" },
        { submittedAt: at(30), tutorId: "a" },
        { submittedAt: at(50), tutorId: "a" },
        { submittedAt: at(60), tutorId: "a" },
        { submittedAt: at(200), tutorId: "b" },
        { submittedAt: at(100), tutorId: null },
      ],
      NOW,
    );
    expect(b.buckets.map((x) => [x.label, x.count])).toEqual([["< 24 h", 1], ["24–48 h", 1], ["2–5 days", 3], ["> 5 days", 1]]);
    expect(b.total).toBe(6);
    expect(b.pastSla).toBe(4);
    expect(b.pastSlaOneTutor).toBe(2);
  });

  it("empty backlog", () => {
    expect(markingBacklog([], NOW)).toMatchObject({ total: 0, pastSla: 0, pastSlaOneTutor: 0 });
  });
});

describe("tutorUtilisation", () => {
  it("averages students per session and sums hours; busiest first", () => {
    const rows = tutorUtilisation([
      { id: "1", name: "Zoe", sessions: [{ students: 7, minutes: 60 }, { students: 6, minutes: 90 }], toMark: 3 },
      { id: "2", name: "Al", sessions: [], toMark: 0 },
      { id: "3", name: "Bo", sessions: [{ students: 4, minutes: 45 }], toMark: 11 },
    ]);
    expect(rows.map((r) => r.name)).toEqual(["Zoe", "Bo", "Al"]);
    expect(rows[0]).toMatchObject({ avg: 6.5, sessions: 2, hours: 2.5, toMark: 3 });
    expect(rows[2].avg).toBeNull();
  });
});

describe("deltas", () => {
  it("percentDelta: signed whole percent with tone; none without a baseline", () => {
    expect(percentDelta(114, 100, "vs Term 3")).toEqual({ text: "+14% vs Term 3", tone: "up" });
    expect(percentDelta(90, 100, "vs Term 3")).toEqual({ text: "−10% vs Term 3", tone: "warn" });
    expect(percentDelta(5, 0, "vs Term 3")).toBeNull();
    expect(percentDelta(100, 100, "vs Term 3")?.tone).toBe("neutral");
  });

  it("R2-2 negative: a tiny baseline is not a percentage, and no delta is above ±999%", () => {
    expect(percentDelta(132, 1, "vs Term 3")).toEqual({ text: "Up from 1 (vs Term 3)", tone: "up" });
    expect(percentDelta(2, 9, "vs Term 3")).toEqual({ text: "Down from 9 (vs Term 3)", tone: "warn" });
    expect(percentDelta(5000, 10, "vs Term 3")).toEqual({ text: "+999%+ vs Term 3", tone: "up" });
    expect(percentDelta(9, 10, "vs Term 3")?.text).toBe("−10% vs Term 3");
    // Words give the direction, tone whether it is good: lower-is-better and falling = "Down", green (as "−10%" is).
    expect(percentDelta(2, 9, "vs Term 3", false)).toEqual({ text: "Down from 9 (vs Term 3)", tone: "up" });
    expect(percentDelta(90, 100, "vs Term 3", false)).toEqual({ text: "−10% vs Term 3", tone: "up" });
  });

  it("R2-2 negative: no count comparison against an empty earlier period", () => {
    expect(countDelta(16, 0, "vs 2025")).toBeNull();
  });

  it("countDelta: signed difference", () => {
    expect(countDelta(186, 177, "vs Term 3")).toEqual({ text: "+9 vs Term 3", tone: "up" });
    expect(countDelta(3, 5, "vs last week")).toEqual({ text: "−2 vs last week", tone: "warn" });
    expect(countDelta(0, 0, "vs 2025")).toBeNull();
  });

  it("pointsDelta: percentage points", () => {
    expect(pointsDelta(92, 93.5, "vs Term 3")).toEqual({ text: "−1.5 pts vs Term 3", tone: "warn" });
    expect(pointsDelta(95, 93, "vs last week")).toEqual({ text: "+2 pts vs last week", tone: "up" });
    expect(pointsDelta(null, 90, "vs Term 3")).toBeNull();
  });
});

describe("attendance", () => {
  it("attendanceRate counts present + late over marked records", () => {
    expect(attendanceRate(["PRESENT", "LATE", "ABSENT", "PENDING", "CANCELLED"])).toBe(66.7);
    expect(attendanceRate(["PENDING"])).toBeNull();
  });

  it("attendanceWeeks: oldest first, attended beats missed in the same week, empty weeks left out", () => {
    const w = (n: number) => new Date(NOW.getTime() - (n * 7 + 1) * DAY);
    expect(
      attendanceWeeks(
        [
          { at: w(0), status: "PRESENT" },
          { at: w(1), status: "ABSENT" },
          { at: w(3), status: "ABSENT" },
          { at: w(3), status: "LATE" },
          { at: w(9), status: "ABSENT" }, // older than 8 weeks
          { at: w(2), status: "PENDING" }, // not marked
        ],
        NOW,
      ),
    ).toEqual([true, false, true]);
  });
});

describe("mergeRisk", () => {
  it("one row per student with every reason; two or more reasons is high risk and sorts first", () => {
    const rows = mergeRisk([
      { studentId: "a", name: "Amy", reason: "Catch-up overdue", tutor: null },
      { studentId: "b", name: "Ben", reason: "Missed 3 sessions", tutor: "Tia" },
      { studentId: "b", name: "Ben", reason: "No lessons in 14 days", tutor: "Tom" },
      { studentId: "b", name: "Ben", reason: "Missed 3 sessions", tutor: null },
    ]);
    expect(rows).toEqual([
      { studentId: "b", name: "Ben", reasons: ["Missed 3 sessions", "No lessons in 14 days"], tutor: "Tia", severity: "high" },
      { studentId: "a", name: "Amy", reasons: ["Catch-up overdue"], tutor: null, severity: "medium" },
    ]);
  });
});

describe("compactAud", () => {
  it("formats chart money compactly", () => {
    expect(compactAud(68400)).toBe("$68.4k");
    expect(compactAud(950)).toBe("$950");
    expect(compactAud(2000)).toBe("$2k");
    expect(compactAud(1_250_000)).toBe("$1.3m");
  });
});

describe("subjectWord", () => {
  it("names subjects the way a sentence needs them", () => {
    expect(subjectWord("MATHEMATICS")).toBe("maths") // R2-10;
    expect(subjectWord("ENGLISH")).toBe("English");
    expect(subjectWord("READING")).toBe("reading");
  });
});

describe("markingBacklog with a clock-skewed hand-in", () => {
  it("a submittedAt slightly in the future counts as just handed in, so the buckets add up to the total (review on #88)", () => {
    const now = new Date("2026-12-02T00:00:00Z");
    const b = markingBacklog([{ submittedAt: new Date(now.getTime() + 60_000), tutorId: null }, { submittedAt: new Date(now.getTime() - 3_600_000), tutorId: null }], now);
    expect(b.buckets.reduce((a, x) => a + x.count, 0)).toBe(b.total);
    expect(b.buckets[0].count).toBe(2);
  });
});
