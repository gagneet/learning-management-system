// @featuretrace:centre-time — Dates and times are shown in the centre's timezone and Australian format, whatever the server or browser zone is.
// Layer: test
// Data flow: tests → lib/academic/timezone.ts (formatInZone) (global)
// Related: lib/academic/timezone.ts
//          tasks/archive/workflow/WF-1-centre-time-everywhere.md
import { DEFAULT_TIMEZONE, formatInZone, zonedParts } from "@/lib/academic/timezone";
import { dayRange } from "@/lib/list-specs";

// 4:25 pm Tuesday 8 December 2026 in Sydney (AEDT, UTC+11) is 05:25 UTC and 10:55 am in Kolkata.
const start = new Date("2026-12-08T05:25:00Z");
const norm = (s: string) => s.replace(/\u202f|\u00a0/g, " ").toLowerCase();

describe("formatInZone", () => {
  it("shows the centre's wall-clock time, not UTC or the viewer's zone", () => {
    expect(norm(formatInZone(start, "Australia/Sydney", "time"))).toBe("4:25 pm");
    expect(norm(formatInZone(start, "Asia/Kolkata", "time"))).toBe("10:55 am");
    expect(norm(formatInZone(start, "UTC", "time"))).toBe("5:25 am");
  });

  it("accepts an ISO string (client components get serialised dates)", () => {
    expect(norm(formatInZone(start.toISOString(), "Australia/Sydney", "time"))).toBe("4:25 pm");
  });

  it("writes dates day-first, never month-first", () => {
    expect(formatInZone(start, "Australia/Sydney", "date")).toBe("8 Dec 2026");
    expect(formatInZone(start, "Australia/Sydney", "numericDate")).toBe("08/12/2026");
    expect(norm(formatInZone(start, "Australia/Sydney", "dateTime"))).toBe("8 dec 2026, 4:25 pm");
    // ICU versions differ on the comma after the weekday.
    expect(norm(formatInZone(start, "Australia/Sydney", "dayDateTime")).replace(/,/g, "")).toBe("tue 8 dec 4:25 pm");
  });

  it("stamp has seconds, for audit rows", () => {
    expect(norm(formatInZone(new Date("2026-12-08T05:33:10Z"), "Australia/Sydney", "stamp"))).toBe("08/12/2026, 4:33:10 pm");
  });

  it("edge: a due date stored as centre midnight stays on that day (UTC would show the day before)", () => {
    const due = new Date("2026-11-17T13:00:00Z"); // 00:00 Wed 18 Nov in Sydney
    expect(formatInZone(due, "Australia/Sydney", "date")).toBe("18 Nov 2026");
    expect(formatInZone(due, "UTC", "date")).toBe("17 Nov 2026");
  });

  it("negative: an unknown zone falls back to the default; a bad or missing date gives a dash", () => {
    expect(formatInZone(start, "Mars/Olympus", "time")).toBe(formatInZone(start, DEFAULT_TIMEZONE, "time"));
    expect(formatInZone("not a date", "Australia/Sydney")).toBe("—");
    expect(formatInZone(null, "Australia/Sydney")).toBe("—");
  });
});

// Review on PR #101: zonedParts (under zonedTimeToUtc and dayRangeInZone) threw RangeError on a bad zone.
it("zonedParts falls back to the default zone instead of throwing on an unknown zone", () => {
  const instant = new Date("2026-12-08T05:25:00Z");
  expect(() => zonedParts(instant, "Not/AZone")).not.toThrow();
  expect(zonedParts(instant, "Not/AZone")).toEqual(zonedParts(instant, "Australia/Sydney"));
});

// WF-1 remaining work: the dayDate format, the audit log's From/To days, and the lint rule that keeps unzoned dates out.
describe("dayDate", () => {
  it("is weekday, day, month on the centre's calendar", () => {
    // 13:30 UTC on 17 Nov is Wed 18 Nov 00:30 in Sydney.
    expect(formatInZone(new Date("2026-11-17T13:30:00Z"), "Australia/Sydney", "dayDate").replace(/,/g, "")).toBe("Wed 18 Nov");
  });
});

describe("dayRange (audit log and transactions From/To)", () => {
  it("is the centre's midnight to the midnight after the To day, not UTC midnight", () => {
    // Sydney is UTC+11 in December: 8 Dec 00:00 local = 7 Dec 13:00 UTC.
    expect(dayRange("2026-12-08", "2026-12-08", "Australia/Sydney")).toEqual({
      gte: new Date("2026-12-07T13:00:00Z"),
      lt: new Date("2026-12-08T13:00:00Z"),
    });
  });

  it("takes either end alone", () => {
    expect(dayRange("2026-12-08", undefined, "UTC")).toEqual({ gte: new Date("2026-12-08T00:00:00Z") });
    expect(dayRange(undefined, "2026-12-08", "UTC")).toEqual({ lt: new Date("2026-12-09T00:00:00Z") });
  });

  it("negative: no days or malformed days give no range", () => {
    expect(dayRange(undefined, undefined, "Australia/Sydney")).toBeUndefined();
    expect(dayRange("2026-13-40", "08/12/2026", "Australia/Sydney")).toBeUndefined();
  });
});

describe("lint rule: no unzoned toLocale*String", () => {
  const lint = async (code: string, filePath = "lib/example.ts") => {
    const { ESLint } = await import("eslint");
    const [result] = await new ESLint({ cwd: process.cwd() }).lintText(code, { filePath });
    return result.messages.filter((m) => m.ruleId === "no-restricted-syntax").length;
  };

  it("flags dates written without a timeZone", async () => {
    expect(await lint(`export const a = (d: Date) => d.toLocaleDateString("en-AU");`)).toBe(1);
    expect(await lint(`export const a = (d: Date) => d.toLocaleTimeString();`)).toBe(1);
    expect(await lint(`export const a = (d: Date) => d.toLocaleString("en-AU", { dateStyle: "medium" });`)).toBe(1);
    expect(await lint(`export const a = (s: string) => new Date(s).toLocaleString("en-AU", { hour12: false });`)).toBe(1);
    expect(await lint(`export const a = (d: Date) => d.toLocaleString();`)).toBe(1);
    // Review on PR #109: a locale alone on a Date variable slipped through.
    expect(await lint(`export const a = (d: Date) => d.toLocaleString("en-AU");`)).toBe(1);
  }, 60_000);

  it("allows zoned dates, numbers with a locale, and the helper's own file", async () => {
    expect(await lint(`export const a = (d: Date, timeZone: string) => d.toLocaleDateString("en-AU", { timeZone });`)).toBe(0);
    expect(await lint(`export const a = (n: number) => n.toLocaleString("en-AU", { style: "currency", currency: "AUD" });`)).toBe(0);
    expect(await lint(`export const a = (n: number) => new Intl.NumberFormat("en-AU").format(n);`)).toBe(0);
    expect(await lint(`export const a = (d: Date) => d.toLocaleDateString();`, "lib/academic/timezone.ts")).toBe(0);
  }, 60_000);
});
