// @featuretrace:centre-time — Dates and times are shown in the centre's timezone and Australian format, whatever the server or browser zone is.
// Layer: test
// Data flow: tests → lib/academic/timezone.ts (formatInZone) (global)
// Related: lib/academic/timezone.ts
//          tasks/workflow/WF-1-centre-time-everywhere.md
import { DEFAULT_TIMEZONE, formatInZone, zonedParts } from "@/lib/academic/timezone";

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
