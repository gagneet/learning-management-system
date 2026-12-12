// @featuretrace:centre-time — AUD-simplify-5: one age rule. Whole years by the exact birthday, with "today" in the centre's
// zone; a decimal age agrees with it (its whole part is always the whole-year age).
// Layer: test
// Related: lib/profile-rules.ts (ageInYears, decimalAge), lib/academic/timezone.ts (dayKeyInZone)
import { ageInYears, decimalAge } from "@/lib/profile-rules";
import { dayKeyInZone, formatInZone } from "@/lib/academic/timezone";

const SYD = "Australia/Sydney";
const born = (y: number, mo: number, d: number) => new Date(Date.UTC(y, mo - 1, d));

describe("ageInYears (exact birthday, centre zone)", () => {
  it("negative: no, invalid or future date of birth → null", () => {
    const now = new Date("2026-12-12T02:00:00Z");
    expect(ageInYears(null, now, SYD)).toBeNull();
    expect(ageInYears(undefined, now, SYD)).toBeNull();
    expect(ageInYears(new Date("nope"), now, SYD)).toBeNull();
    expect(ageInYears(born(2027, 1, 1), now, SYD)).toBeNull();
  });
  it("positive: birthday today counts; the day before does not", () => {
    const now = new Date("2026-12-12T02:00:00Z"); // 1 pm on 12 Dec in Sydney
    expect(ageInYears(born(2016, 12, 12), now, SYD)).toBe(10);
    expect(ageInYears(born(2016, 12, 13), now, SYD)).toBe(9);
    expect(ageInYears(born(2026, 12, 12), now, SYD)).toBe(0); // born today
  });
  it("edge: 29 Feb birthday is reached on 1 Mar in a common year, on 29 Feb in a leap year", () => {
    const dob = born(2016, 2, 29);
    expect(ageInYears(dob, new Date("2027-02-28T02:00:00Z"), SYD)).toBe(10);
    expect(ageInYears(dob, new Date("2027-03-01T02:00:00Z"), SYD)).toBe(11);
    expect(ageInYears(dob, new Date("2028-02-28T02:00:00Z"), SYD)).toBe(11);
    expect(ageInYears(dob, new Date("2028-02-29T02:00:00Z"), SYD)).toBe(12);
  });
  it("edge: the birthday starts at midnight in the centre’s zone, not at UTC midnight", () => {
    const dob = born(2016, 12, 13);
    // 13:30 UTC on 12 Dec = 12:30 am on 13 Dec in Sydney (AEDT, +11): the birthday has started there, not in UTC.
    const justAfterSydMidnight = new Date("2026-12-12T13:30:00Z");
    expect(ageInYears(dob, justAfterSydMidnight, SYD)).toBe(10);
    expect(ageInYears(dob, justAfterSydMidnight, "UTC")).toBe(9);
    // 12:30 UTC = 11:30 pm on 12 Dec in Sydney: not yet.
    expect(ageInYears(dob, new Date("2026-12-12T12:30:00Z"), SYD)).toBe(9);
  });
  it("edge: DST change day (Sydney clocks go forward on 4 Oct 2026)", () => {
    const dob = born(2016, 10, 4);
    expect(ageInYears(dob, new Date("2026-10-03T13:59:00Z"), SYD)).toBe(9); // 11:59 pm AEST on 3 Oct
    expect(ageInYears(dob, new Date("2026-10-03T14:00:00Z"), SYD)).toBe(10); // midnight on 4 Oct
  });
  it("edge: an unknown zone falls back to the default (Sydney)", () => {
    expect(ageInYears(born(2016, 12, 13), new Date("2026-12-12T13:30:00Z"), "Not/AZone")).toBe(10);
  });
});

describe("decimalAge", () => {
  it("negative: no, invalid or future date → null", () => {
    const now = new Date("2026-12-12T02:00:00Z");
    expect(decimalAge(null, now, SYD)).toBeNull();
    expect(decimalAge(new Date("nope"), now, SYD)).toBeNull();
    expect(decimalAge(born(2027, 1, 1), now, SYD)).toBeNull();
  });
  it("positive: whole on the birthday, about half way six months on", () => {
    expect(decimalAge(born(2016, 12, 12), new Date("2026-12-12T02:00:00Z"), SYD)).toBe(10);
    const half = decimalAge(born(2016, 6, 12), new Date("2026-12-12T02:00:00Z"), SYD)!;
    expect(half).toBeGreaterThan(10.49);
    expect(half).toBeLessThan(10.51);
  });
  it("edge: the day before a birthday stays below the next whole year (agrees with ageInYears)", () => {
    const now = new Date("2026-12-12T02:00:00Z");
    const a = decimalAge(born(2016, 12, 13), now, SYD)!;
    expect(Math.floor(a)).toBe(ageInYears(born(2016, 12, 13), now, SYD));
    expect(a).toBeLessThan(10);
    expect(a).toBeGreaterThan(9.99);
  });
  it("edge: 29 Feb in a common year: 28 Feb is still the old age", () => {
    const dob = born(2016, 2, 29);
    expect(Math.floor(decimalAge(dob, new Date("2027-02-28T02:00:00Z"), SYD)!)).toBe(10);
    expect(decimalAge(dob, new Date("2027-03-01T02:00:00Z"), SYD)).toBe(11);
  });
});

describe("dayKeyInZone", () => {
  it("positive: the calendar day in the zone, as YYYY-MM-DD", () => {
    expect(dayKeyInZone(new Date("2026-12-12T12:30:00Z"), SYD)).toBe("2026-12-12");
    expect(dayKeyInZone(new Date("2026-12-12T13:30:00Z"), SYD)).toBe("2026-12-13");
    expect(dayKeyInZone(new Date("2026-12-12T13:30:00Z"), "UTC")).toBe("2026-12-12");
  });
});

describe("formatInZone presets replace the local formatters byte for byte", () => {
  const d = new Date("2026-12-08T05:25:00Z");
  it("dayMonth, dayDate and date", () => {
    const local = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-AU", { timeZone: SYD, ...o }).format(d);
    expect(formatInZone(d, SYD, "dayMonth")).toBe(local({ day: "numeric", month: "short" }));
    expect(formatInZone(d, SYD, "dayDate")).toBe(local({ weekday: "short", day: "numeric", month: "short" }).replace(",", ""));
    expect(formatInZone(d, SYD, "date")).toBe(local({ day: "numeric", month: "short", year: "numeric" }));
  });
  it("negative: an invalid date gives —", () => {
    expect(formatInZone(new Date("nope"), SYD, "dayMonth")).toBe("—");
  });
});
