// @featuretrace:centre-time — R2-14: one date/time format, one name per figure, and quiet after sign-out.
// Layer: test
// Data flow: tests → formatInZone · clock/whenLabel · pollNotifications · classSubjectGap · METRIC_HINT · source scans (global)
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { formatInZone } from "@/lib/academic/timezone";
import { clock } from "@/lib/tutoring/my-day";
import { whenLabel } from "@/lib/parent-overview";
import { pollNotifications } from "@/lib/notification-poll";
import { classSubjectGap } from "@/lib/supervisor/assessment-analytics";
import { METRIC_HINT } from "@/lib/supervisor-analytics";

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(p) ? [p] : [];
  });
const SOURCE = ["app", "lib", "components"].flatMap(files);

describe("one format (R2-14 #1)", () => {
  const at = new Date("2026-12-08T05:30:00Z");
  it("positive: presets for a Sydney and a Perth centre, no comma after the weekday, lower-case am/pm", () => {
    expect(formatInZone(at, "Australia/Sydney", "time")).toBe("4:30 pm");
    expect(formatInZone(at, "Australia/Perth", "time")).toBe("1:30 pm");
    expect(formatInZone(at, "Australia/Sydney", "dayDate")).toBe("Tue 8 Dec");
    expect(formatInZone(at, "Australia/Perth", "dayDateTime")).toBe("Tue 8 Dec, 1:30 pm");
    expect(formatInZone(at, "Australia/Sydney", "date")).toBe("8 Dec 2026");
    expect(formatInZone(at, "Australia/Sydney", "longDateTime")).toBe("Tuesday 8 December 2026, 4:30 pm");
    expect(formatInZone(at, "Australia/Sydney", "longDate")).toBe("Tuesday 8 December 2026");
    expect(formatInZone(at, "Australia/Sydney", "dayMonth")).toBe("8 Dec");
    expect(clock(at, "Australia/Sydney")).toBe("4:30 pm");
    expect(whenLabel(at, "Australia/Sydney")).toBe("Tue 8 Dec · 4:30 pm");
  });
  it("edge: daylight saving starts in Sydney (4 Oct 2026); Perth has none", () => {
    expect(formatInZone(new Date("2026-10-03T23:30:00Z"), "Australia/Sydney", "dayDateTime")).toBe("Sun 4 Oct, 10:30 am");
    expect(formatInZone(new Date("2026-10-03T23:30:00Z"), "Australia/Perth", "dayDateTime")).toBe("Sun 4 Oct, 7:30 am");
  });
  it("negative: no toLocaleDateString/TimeString, and no zoned toLocaleString, outside lib/academic/timezone.ts", () => {
    const bad = SOURCE.filter((f) => !f.endsWith("lib/academic/timezone.ts")).filter((f) =>
      /toLocale(Date|Time)String\(|toLocaleString\([^)]*timeZone/.test(readFileSync(f, "utf8")),
    );
    expect(bad).toEqual([]);
  });
});

describe("quiet after sign-out (R2-14 #5)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it("negative: a 401 stops the timer and reports it once", async () => {
    const get = vi.fn().mockResolvedValue({ ok: false, status: 401 });
    const onUnauthorised = vi.fn();
    pollNotifications({ get, every: 30_000, onData: vi.fn(), onUnauthorised });
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(get).toHaveBeenCalledTimes(1);
    expect(onUnauthorised).toHaveBeenCalledTimes(1);
  });
  it("positive: signed in it keeps polling; stop() ends it", async () => {
    const get = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ notifications: [] }) });
    const onData = vi.fn();
    const stop = pollNotifications({ get, every: 30_000, onData, onUnauthorised: vi.fn() });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(get).toHaveBeenCalledTimes(3);
    stop();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(get).toHaveBeenCalledTimes(3);
    expect(onData).toHaveBeenCalledWith([]);
  });
});

describe("class level gaps (R2-14 #4)", () => {
  const dob = new Date("2016-12-01");
  const now = new Date("2026-12-08");
  const ps = [{ subject: "ENGLISH", currentAge: { ageYear: 8, ageMonth: 0 } }];
  it("negative: a course class ('Computer science') gets no English/Maths gap", () => {
    expect(classSubjectGap("Computer science", dob, ps, now, "Australia/Sydney")).toEqual({ levelled: false, gap: null });
  });
  it("positive/edge: a Maths class uses Maths only (no fallback to English); no subject → every placement", () => {
    expect(classSubjectGap("Mathematics", dob, ps, now, "Australia/Sydney")).toEqual({ levelled: true, gap: null });
    expect(classSubjectGap("English", dob, ps, now, "Australia/Sydney").gap).toBeLessThan(0);
    expect(classSubjectGap(null, dob, ps, now, "Australia/Sydney").gap).toBeLessThan(0);
  });
});

describe("one name per figure (R2-14 #2, #3)", () => {
  it("positive: each hint says what is counted and for which period", () => {
    expect(METRIC_HINT.activeStudents("this term")).toBe("Students booked into at least one session this term");
    expect(METRIC_HINT.lessonsMarked("this week")).toBe("Level lessons marked this week, at any score");
    expect(METRIC_HINT.lessonsMastered).toBe("Lessons mastered at each student's current level, at their pass mark");
  });
  it("negative: no tile calls marked lessons 'mastered', and 'Lessons done' is gone", () => {
    const overview = readFileSync("lib/supervisor/overview.ts", "utf8");
    expect(overview).not.toMatch(/label: "Lessons mastered"/);
    expect(SOURCE.filter((f) => readFileSync(f, "utf8").includes('"Lessons done"'))).toEqual([]);
  });
});

describe("one term each (R2-14 #6)", () => {
  it("negative: visible text says Tutor, centre and Maths (not Teacher, Center, Numeracy)", () => {
    const bad = SOURCE.filter((f) => f.endsWith(".tsx")).flatMap((f) =>
      [...readFileSync(f, "utf8").matchAll(/>([^<>{}]*)</g)]
        .map((m) => m[1])
        .filter((t) => /\b(Teacher|Teachers|Center|Centers)\b|\bNumeracy\b(?! age)/.test(t))
        .map((t) => `${f}: ${t.trim()}`),
    );
    expect(bad).toEqual([]);
  });
});
