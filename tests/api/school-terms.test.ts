// @featuretrace:school-terms — R2-4: terms are the centre's school terms (default NSW), expected year follows the school year.
// Layer: test
// Data flow: Center.settings.terms → termsFor / termOf / periodRanges / termPoints; User.foundationYear → expectedSchoolYear (centre-scoped)
// Related: lib/academic/school-terms.ts, lib/supervisor-analytics.ts, lib/parent-overview.ts,
//          app/api/academic/centre-settings/terms/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import {
  NSW_TERMS,
  expectedSchoolYear,
  isHolidaySpan,
  parseTermsInput,
  termOf,
  termsFor,
  termStart,
  termEnd,
} from "@/lib/academic/school-terms";
import { dayKeyInZone } from "@/lib/academic/timezone";
import { attendanceWeeks, periodRanges } from "@/lib/supervisor-analytics";
import { termPoints } from "@/lib/parent-overview";
import { prisma } from "@/lib/prisma";
import { auth as authFn } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { GET, PUT } from "@/app/api/academic/centre-settings/terms/route";

vi.mock("@/lib/prisma", () => {
  const p: Record<string, unknown> = { center: { findUnique: vi.fn(), update: vi.fn() }, $queryRaw: vi.fn() };
  p.$transaction = vi.fn((fn: (tx: unknown) => unknown) => fn(p));
  return { prisma: p };
});
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));
const findCentre = prisma.center.findUnique as unknown as Mock;
const updateCentre = prisma.center.update as unknown as Mock;
const auth = authFn as unknown as Mock;

const TZ = "Australia/Sydney";
const t = (term: 1 | 2 | 3 | 4, start: string, end: string) => ({ term, start, end });
// A western-division-like centre: Term 1 starts a week later than the eastern division.
const WESTERN_2027 = [t(1, "2027-02-10", "2027-04-09"), t(2, "2027-04-29", "2027-07-02"), t(3, "2027-07-20", "2027-09-24"), t(4, "2027-10-11", "2027-12-17")];

describe("termsFor / termOf", () => {
  it("negative: a date in the school holidays belongs to no term", () => {
    const { terms } = termsFor(null, 2027);
    expect(termOf("2027-04-20", terms)).toBeNull(); // April holidays
    expect(termOf("2027-12-25", terms)).toBeNull();
    expect(termOf("2027-01-15", terms)).toBeNull();
  });

  it("negative: a centre with no dates falls back to the NSW defaults with the flag, not to quarters", () => {
    const r = termsFor({}, 2026);
    expect(r.isDefault).toBe(true);
    expect(r.terms).toEqual(NSW_TERMS[2026]);
    expect(r.terms[0].start).not.toBe("2026-01-01");
    expect(termsFor({ terms: { 2026: "junk" } }, 2026).isDefault).toBe(true);
  });

  it("positive: 15 October 2027 is Term 4; Term 4 2026 contains early December", () => {
    expect(termOf("2027-10-15", termsFor(null, 2027).terms)?.term).toBe(4);
    expect(termOf("2026-12-03", termsFor(null, 2026).terms)?.term).toBe(4);
  });

  it("a year with no built-in table is pre-filled from the latest NSW year, still flagged as default", () => {
    const r = termsFor(null, 2029);
    expect(r.isDefault).toBe(true);
    expect(r.terms.map((x) => x.start.slice(0, 4))).toEqual(["2029", "2029", "2029", "2029"]);
  });

  it("edge: western-division-like dates entered by the centre are used and not flagged", () => {
    const r = termsFor({ terms: { 2027: WESTERN_2027 } }, 2027);
    expect(r.isDefault).toBe(false);
    expect(termOf("2027-02-05", r.terms)).toBeNull(); // eastern Term 1 has started, this centre's hasn't
    expect(termOf("2027-02-10", r.terms)?.term).toBe(1);
  });

  it("edge: a term spanning the daylight-saving change is whole calendar days in the centre zone", () => {
    // NSW daylight saving ends on Sunday 4 April 2027; Term 1 runs 3 Feb – 9 Apr.
    const t1 = termsFor(null, 2027).terms[0];
    expect(termStart(t1, TZ).toISOString()).toBe("2027-02-02T13:00:00.000Z"); // 3 Feb 00:00 AEDT (+11)
    expect(termEnd(t1, TZ).toISOString()).toBe("2027-04-09T14:00:00.000Z"); // 10 Apr 00:00 AEST (+10)
    expect(termOf(dayKeyInZone(new Date("2027-04-09T13:30:00Z"), TZ), [t1])?.term).toBe(1); // 11:30 pm on 9 Apr
    expect(termOf(dayKeyInZone(new Date("2027-04-09T14:30:00Z"), TZ), [t1])).toBeNull(); // 12:30 am on 10 Apr
  });

  it("isHolidaySpan: a week wholly in the holidays, not one that touches a term", () => {
    expect(isHolidaySpan(null, TZ, new Date("2027-04-12T00:00:00Z"), new Date("2027-04-19T00:00:00Z"))).toBe(true);
    expect(isHolidaySpan(null, TZ, new Date("2027-04-06T00:00:00Z"), new Date("2027-04-13T00:00:00Z"))).toBe(false);
  });
});

describe("parseTermsInput", () => {
  it("accepts four terms in order inside the year", () => {
    expect(parseTermsInput({ year: 2027, terms: WESTERN_2027 })).toEqual({ ok: true, year: 2027, terms: WESTERN_2027 });
  });
  it("refuses start after end, out of order, overlapping, outside the year and bad dates", () => {
    const bad = (terms: unknown, year = 2027) => parseTermsInput({ year, terms }).ok;
    const w = WESTERN_2027;
    expect(bad([t(1, "2027-04-09", "2027-02-10"), w[1], w[2], w[3]])).toBe(false);
    expect(bad([w[1], w[0], w[2], w[3]])).toBe(false);
    expect(bad([w[0], t(2, "2027-04-05", "2027-07-02"), w[2], w[3]])).toBe(false);
    expect(bad([t(1, "2026-12-30", "2027-04-09"), w[1], w[2], w[3]])).toBe(false);
    expect(bad([t(1, "2027-02-30", "2027-04-09"), w[1], w[2], w[3]])).toBe(false);
    expect(bad(w.slice(0, 3))).toBe(false);
    expect(bad(w, 1999)).toBe(false);
  });
});

describe("expectedSchoolYear", () => {
  it("positive: a child born 1 June is in the same expected year in March and in August", () => {
    const dob = new Date("2016-06-01T00:00:00Z"); // turns 5 before 31 July 2021 → Foundation 2021
    expect(expectedSchoolYear(dob, null, 2026)).toBe(5);
    // The year depends on the calendar year only, so March and August agree by construction.
  });
  it("the NSW cut-off: turns 5 by 31 July starts Foundation that year, after it the next year", () => {
    expect(expectedSchoolYear(new Date("2016-07-31T00:00:00Z"), null, 2026)).toBe(5);
    expect(expectedSchoolYear(new Date("2016-08-01T00:00:00Z"), null, 2026)).toBe(4);
    expect(expectedSchoolYear(new Date("2023-01-01T00:00:00Z"), null, 2026)).toBeNull(); // not at school yet (review on #137: not Foundation)
    expect(expectedSchoolYear(null, null, 2026)).toBeNull();
  });
  it("a recorded school year overrides date of birth; repeating or accelerated, the record wins", () => {
    const dob = new Date("2016-06-01T00:00:00Z"); // DOB says Year 5 in 2026
    expect(expectedSchoolYear(dob, 2022, 2026)).toBe(4); // repeating
    expect(expectedSchoolYear(dob, 2020, 2026)).toBe(6); // accelerated
    expect(expectedSchoolYear(null, 2023, 2026)).toBe(3);
  });
});

describe("periodRanges on school terms", () => {
  const NOW = new Date("2026-12-01T23:00:00Z"); // Wed 2 Dec 2026, 10:00 AEDT

  it("term = the centre's current term vs the previous term; default dates are flagged", () => {
    const r = periodRanges("term", NOW, TZ, null);
    expect(r.label).toBe("Term 4 2026");
    expect(r.vsLabel).toBe("vs Term 3");
    expect(r.defaultTerms).toBe(true);
    expect(r.current.start.toISOString()).toBe("2026-10-12T13:00:00.000Z"); // 13 Oct 00:00 AEDT
    expect(r.current.end).toBe(NOW);
    expect(r.previous.start.toISOString()).toBe("2026-07-20T14:00:00.000Z"); // 21 Jul 00:00 AEST
    expect(r.previous.end.getTime() - r.previous.start.getTime()).toBe(NOW.getTime() - r.current.start.getTime());
  });

  it("in the holidays: the most recent term, whole; Term 1 compares with last year's Term 4", () => {
    const jan = periodRanges("term", new Date("2027-01-10T00:00:00Z"), TZ, null);
    expect(jan.label).toBe("Term 4 2026");
    expect(jan.thisLabel).toBe("last term");
    expect(jan.current.end.toISOString()).toBe("2026-12-17T13:00:00.000Z"); // 18 Dec 00:00 AEDT
    const feb = periodRanges("term", new Date("2027-02-10T00:00:00Z"), TZ, null);
    expect(feb.label).toBe("Term 1 2027");
    expect(feb.vsLabel).toBe("vs Term 4");
    expect(feb.previous.start.toISOString()).toBe("2026-10-12T13:00:00.000Z");
  });

  it("centre dates are not flagged; week and year are unchanged", () => {
    const r = periodRanges("term", new Date("2027-02-08T00:00:00Z"), TZ, { terms: { 2027: WESTERN_2027 } });
    expect(r.label).toBe("Term 4 2026"); // this centre's Term 1 hasn't started
    expect(periodRanges("term", new Date("2027-02-12T00:00:00Z"), TZ, { terms: { 2027: WESTERN_2027 } })).toMatchObject({ label: "Term 1 2027", defaultTerms: false });
    expect(periodRanges("week", NOW, TZ, null)).toMatchObject({ label: "Week of 30 Nov", defaultTerms: false });
    expect(periodRanges("year", NOW, TZ, null)).toMatchObject({ label: "2026", defaultTerms: false });
  });
});

describe("parent chart terms", () => {
  it("termPoints follow the school terms: past terms end on their last day, this term at now, later terms null", () => {
    const now = new Date("2026-08-01T00:00:00Z");
    const pts = termPoints(now, TZ, null);
    expect(pts.map((p) => p.label)).toEqual(["Term 1", "Term 2", "Term 3", "Term 4"]);
    expect(pts[1].at!.toISOString()).toBe("2026-07-03T13:59:59.999Z"); // end of Fri 3 Jul AEST
    expect(pts[2].at).toBe(now);
    expect(pts[3].at).toBeNull();
  });
});

describe("attendance weeks in the holidays", () => {
  it("a holiday week is labelled holiday, not missed; a week the student came is still attended", () => {
    const now = new Date("2027-04-27T00:00:00Z"); // Tue 27 Apr; 13–26 Apr is the April holidays
    const DAY = 86_400_000;
    const holiday = (s: Date, e: Date) => isHolidaySpan(null, TZ, s, e);
    const weeks = attendanceWeeks(
      [
        { at: new Date(now.getTime() - 2 * DAY), status: "ABSENT" }, // holiday week 0
        { at: new Date(now.getTime() - 9 * DAY), status: "PRESENT" }, // holiday week 1
        { at: new Date(now.getTime() - 16 * DAY), status: "ABSENT" }, // term week
      ],
      now,
      3,
      holiday,
    );
    expect(weeks).toEqual([false, true, "holiday"]);
  });
});

describe("PUT /api/academic/centre-settings/terms", () => {
  const req = (body: unknown) => new NextRequest("http://x/api/academic/centre-settings/terms", { method: "PUT", body: JSON.stringify(body) });
  beforeEach(() => {
    vi.clearAllMocks();
    findCentre.mockResolvedValue({ settings: { supervisorCanSeeMoney: true } });
  });

  it("a centre admin saves one year's dates into Center.settings.terms, audited", async () => {
    auth.mockResolvedValue({ user: { id: "a", name: "A", role: "CENTER_ADMIN", centerId: "c1" } });
    const res = await PUT(req({ year: 2027, terms: WESTERN_2027 }));
    expect(res.status).toBe(200);
    expect(updateCentre).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { settings: { supervisorCanSeeMoney: true, terms: { 2027: WESTERN_2027 } } },
    });
    expect(auditUpdate).toHaveBeenCalled();
  });

  it("refuses invalid dates, a centreId in the body, and roles without centre settings", async () => {
    auth.mockResolvedValue({ user: { id: "a", name: "A", role: "CENTER_ADMIN", centerId: "c1" } });
    expect((await PUT(req({ year: 2027, terms: WESTERN_2027.slice(1) }))).status).toBe(400);
    expect((await PUT(req({ year: 2027, terms: WESTERN_2027, centreId: "c2" }))).status).toBe(403);
    auth.mockResolvedValue({ user: { id: "t", name: "T", role: "TEACHER", centerId: "c1" } });
    expect((await PUT(req({ year: 2027, terms: WESTERN_2027 }))).status).toBe(403);
    expect(updateCentre).not.toHaveBeenCalled();
  });

  it("GET returns this year's and next year's terms, pre-filled from the default", async () => {
    auth.mockResolvedValue({ user: { id: "a", name: "A", role: "CENTER_ADMIN", centerId: "c1" } });
    const json = (await (await GET()).json()) as { years: { year: number; isDefault: boolean }[] };
    expect(json.years).toHaveLength(2);
    expect(json.years.every((y) => y.isDefault)).toBe(true);
  });
});

describe("review on #137", () => {
  it("edge: a child not yet at school has no expected year (not Foundation)", () => {
    expect(expectedSchoolYear(null, 2029, 2027)).toBeNull();
    expect(expectedSchoolYear(new Date("2024-03-01"), null, 2027)).toBeNull();
    expect(expectedSchoolYear(null, 2027, 2027)).toBe(0);
  });
  it("negative: terms stored as an array are ignored (NSW defaults, flagged)", () => {
    expect(termsFor({ terms: [] }, 2027).isDefault).toBe(true);
  });
});
