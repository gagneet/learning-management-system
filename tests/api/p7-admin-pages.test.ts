// @featuretrace:p7-admin — Phase 7 admin, shared and assessor pages: the pure shaping behind each redesigned page.
// Layer: test
// Related: components/ui/RoleChip.tsx, lib/profile-rules.ts, lib/admin/week-calendar.ts, lib/marking/turnaround.ts,
//          lib/marking/moderation.ts, lib/marking/rubrics.ts, components/templates/FormPage.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RoleChip } from "@/components/ui/RoleChip";
import { FormSection } from "@/components/templates";
import { ageInYears, studentMayWriteFreeText, FREE_TEXT_MIN_AGE } from "@/lib/profile-rules";
import { mondayOf, weekDays, weekSlots } from "@/lib/admin/week-calendar";
import { turnaroundSummary } from "@/lib/marking/turnaround";
import { rubricScores } from "@/lib/marking/moderation";
import { RUBRIC_LIBRARY, rubricFor } from "@/lib/marking/rubrics";
import { ownershipCounts } from "@/lib/admin/curriculum-owner";
import { roleBars, statusBars } from "@/lib/admin/system-analytics";
import { SaveStatus } from "@/components/templates/SaveStatus";
import { ChoiceGroup } from "@/components/settings/ChoiceGroup";

describe("RoleChip", () => {
  it("names the role in words, in its role tint (ASSESSOR included)", () => {
    const html = renderToStaticMarkup(h(RoleChip, { role: "ASSESSOR" }));
    expect(html).toContain(">Assessor<");
    expect(html).toContain("background:#F8EAF2");
    expect(html).toContain("color:#8E3168");
  });
  it("a tutor reads as Tutor; an unknown role falls back to neutral words", () => {
    expect(renderToStaticMarkup(h(RoleChip, { role: "TEACHER" }))).toContain(">Tutor<");
    expect(renderToStaticMarkup(h(RoleChip, { role: "SOMETHING_NEW" }))).toContain(">something new<");
  });
});

describe("FormSection as a section", () => {
  it("renders a region named by a visible h2 (settings pages hold one form per section)", () => {
    const html = renderToStaticMarkup(h(FormSection, { title: "Rewards", as: "section", id: "rewards" }, h("form")));
    expect(html).toMatch(/<section[^>]*id="rewards"[^>]*aria-labelledby="rewards-title"/);
    expect(html).toMatch(/<h2[^>]*id="rewards-title"[^>]*>Rewards<\/h2>/);
    expect(html).not.toContain("<fieldset");
  });
  it("stays a fieldset by default", () => {
    expect(renderToStaticMarkup(h(FormSection, { title: "Group" }, "x"))).toContain("<fieldset");
  });
});

describe("profile rules", () => {
  const now = new Date("2026-12-02T00:00:00Z");
  it("age in whole years from the date of birth", () => {
    expect(ageInYears(new Date("2011-12-02"), now)).toBe(15);
    expect(ageInYears(new Date("2011-12-03"), now)).toBe(14);
    expect(ageInYears(null, now)).toBeNull();
  });
  it("students under 15 (or with no date of birth) get no free text; staff and parents always do", () => {
    expect(FREE_TEXT_MIN_AGE).toBe(15);
    expect(studentMayWriteFreeText("STUDENT", new Date("2011-12-02"), now)).toBe(true);
    expect(studentMayWriteFreeText("STUDENT", new Date("2016-01-01"), now)).toBe(false);
    expect(studentMayWriteFreeText("STUDENT", null, now)).toBe(false);
    expect(studentMayWriteFreeText("TEACHER", null, now)).toBe(true);
    expect(studentMayWriteFreeText("PARENT", new Date("2016-01-01"), now)).toBe(true);
  });
});

describe("week calendar", () => {
  const rule = (o: Partial<{ id: string; daysOfWeek: number[]; startTime: string; durationMin: number; startDate: Date; endDate: Date | null; isActive: boolean }>) => ({
    id: "r1", daysOfWeek: [1, 3], startTime: "16:30", durationMin: 60, startDate: new Date("2026-01-01"), endDate: null, isActive: true, ...o,
  });
  it("Monday of the week a date falls in (date-only, Monday first)", () => {
    expect(mondayOf("2026-12-02")).toBe("2026-11-30"); // Wednesday → Monday
    expect(mondayOf("2026-12-06")).toBe("2026-11-30"); // Sunday belongs to the week before
    expect(weekDays("2026-11-30").map((d) => d.label)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  });
  it("places each active rule on its weekdays with an end time, earliest first", () => {
    const days = weekSlots([rule({}), rule({ id: "r2", daysOfWeek: [1], startTime: "09:00", durationMin: 45 })], "2026-11-30");
    expect(days[0].slots.map((s) => `${s.start}–${s.end}`)).toEqual(["09:00–09:45", "16:30–17:30"]);
    expect(days[2].slots).toHaveLength(1); // Wednesday
    expect(days[6].slots).toHaveLength(0); // Sunday (0) not in the rule
  });
  it("leaves out inactive rules and days outside a rule's date range", () => {
    const days = weekSlots([rule({ isActive: false }), rule({ id: "r3", daysOfWeek: [1, 3], startDate: new Date("2026-12-02"), endDate: null })], "2026-11-30");
    expect(days[0].slots).toHaveLength(0); // Monday is before r3 starts
    expect(days[2].slots.map((s) => s.ruleId)).toEqual(["r3"]);
    const ended = weekSlots([rule({ endDate: new Date("2026-11-30") })], "2026-11-30");
    expect(ended[0].slots).toHaveLength(1);
    expect(ended[2].slots).toHaveLength(0);
  });
  it("wraps past midnight without breaking the clock", () => {
    expect(weekSlots([rule({ daysOfWeek: [1], startTime: "23:30", durationMin: 60 })], "2026-11-30")[0].slots[0].end).toBe("00:30");
  });
});

describe("turnaround summary", () => {
  const now = new Date("2026-12-02T12:00:00Z");
  const h = (n: number) => n * 3_600_000;
  const mark = (releasedAgo: number, turnaround: number, markerId = "me") => {
    const releasedAt = new Date(now.getTime() - h(releasedAgo));
    return { submittedAt: new Date(releasedAt.getTime() - h(turnaround)), releasedAt, markerId };
  };
  it("median hours and 48 h SLA breaches over 30 days, for the centre and for me", () => {
    const s = turnaroundSummary([mark(1, 10), mark(2, 60), mark(3, 20, "other"), mark(24 * 40, 100)], "me", now);
    expect(s.released).toBe(3); // the 40-day-old mark is outside the window
    expect(s.medianHours).toBe(20);
    expect(s.breaches).toBe(1);
    expect(s.mine).toEqual({ released: 2, medianHours: 35, breaches: 1 });
  });
  it("weekly series (8 weeks, Monday start, oldest first) with median and breach count", () => {
    const s = turnaroundSummary([mark(1, 10), mark(2, 60), mark(24 * 8, 30)], "me", now);
    expect(s.weeks).toHaveLength(8);
    expect(s.weeks.at(-1)).toMatchObject({ label: "30 Nov", medianHours: 35, breaches: 1, released: 2 });
    expect(s.weeks.at(-2)).toMatchObject({ label: "23 Nov", medianHours: 30, breaches: 0, released: 1 });
    expect(s.weeks[0]).toMatchObject({ medianHours: null, released: 0 });
  });
  it("skips marks without a hand-in time", () => {
    expect(turnaroundSummary([{ submittedAt: null, releasedAt: now, markerId: "me" }], "me", now).released).toBe(0);
  });
});

describe("moderation", () => {
  it("reads a stored rubric into criterion rows, tolerating bad JSON", () => {
    expect(rubricScores([{ criterion: "Structure", score: 3, max: 4 }, { criterion: "Accuracy", score: null, max: 4 }])).toEqual([
      { criterion: "Structure", score: 3, max: 4 },
      { criterion: "Accuracy", score: null, max: 4 },
    ]);
    expect(rubricScores("nope")).toEqual([]);
    expect(rubricScores([{ bad: true }])).toEqual([]);
  });
});

describe("rubric library", () => {
  it("lists every built-in rubric with the subjects that use it, matching rubricFor", () => {
    expect(RUBRIC_LIBRARY.map((r) => r.name)).toEqual(["Writing", "Reading", "Mathematics", "General"]);
    for (const r of RUBRIC_LIBRARY) {
      expect(r.criteria).toHaveLength(4);
      for (const s of r.subjects) expect(rubricFor(s)).toBe(r.criteria);
    }
  });
});

describe("curriculum ownership", () => {
  it("counts platform rows (no centre) and centre-owned rows", () => {
    expect(ownershipCounts([{ centreId: null }, { centreId: "c1" }, { centreId: null }])).toEqual({ platform: 2, centre: 1 });
  });
});

describe("system analytics", () => {
  it("users by role: fixed role order, words, role-tint bars", () => {
    expect(roleBars([{ role: "TEACHER", _count: 3 }, { role: "STUDENT", _count: 10 }, { role: "ASSESSOR", _count: 1 }])).toEqual([
      { label: "Student", value: 10, color: "#0E7C86" },
      { label: "Tutor", value: 3, color: "#2F62B8" },
      { label: "Assessor", value: 1, color: "#A23B7A" },
    ]);
  });
  it("courses by status in words, published first", () => {
    expect(statusBars([{ status: "DRAFT", _count: 2 }, { status: "PUBLISHED", _count: 5 }]).map((b) => `${b.label}:${b.value}`)).toEqual(["Published:5", "Draft:2"]);
  });
});

describe("settings building blocks", () => {
  it("SaveStatus: errors are alerts, saves are plain words, idle is empty", () => {
    expect(renderToStaticMarkup(h(SaveStatus, { state: { kind: "error", message: "Nope" } }))).toContain('role="alert"');
    expect(renderToStaticMarkup(h(SaveStatus, { state: { kind: "saved", message: "Saved." } }))).toMatch(/^<span[^>]*>Saved\.<\/span>$/);
    expect(renderToStaticMarkup(h(SaveStatus, { state: { kind: "idle" } }))).toBe("");
  });
  it("ChoiceGroup: a named radio group, the current choice checked", () => {
    const html = renderToStaticMarkup(
      h(ChoiceGroup, { name: "theme", legend: "Theme", value: "DARK", onChange: () => {}, choices: [{ value: "LIGHT", label: "Light" }, { value: "DARK", label: "Dark" }] }),
    );
    expect(html).toContain("<legend");
    expect((html.match(/type="radio"/g) ?? []).length).toBe(2);
    const dark = html.match(/<input[^>]*value="DARK"[^>]*>/)?.[0] ?? "";
    expect(dark).toContain("checked");
    expect(html.match(/<input[^>]*value="LIGHT"[^>]*>/)?.[0]).not.toContain("checked");
  });
});
