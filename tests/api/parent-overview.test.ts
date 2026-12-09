// @featuretrace:parent-overview — Parent dashboard shaping: Year levels only, term line, labels.
// Layer: test
// Related: lib/parent-overview.ts
//          app/dashboard/parent/ParentDashboardView.tsx
import {
  dayLabel,
  dayMonth,
  expectedByTerm,
  latestChange,
  levelByTerm,
  levelStory,
  modeLabel,
  progressTag,
  subjectName,
  termFigure,
  termPoints,
  whenLabel,
  yearOrdinal,
  yearAxis,
  yearShort,
} from "@/lib/parent-overview";

const TZ = "Australia/Sydney";
const NOW = new Date("2026-12-01T23:00:00Z"); // Wed 2 Dec 2026, 10:00 AEDT

describe("year levels", () => {
  it("yearOrdinal reads Foundation and Year n only", () => {
    expect(yearOrdinal("Foundation")).toBe(0);
    expect(yearOrdinal("Year 12")).toBe(12);
    expect(yearOrdinal("8.3")).toBeNull();
    expect(yearOrdinal(null)).toBeNull();
    expect(yearShort(0)).toBe("F");
    expect(yearShort(4)).toBe("Yr 4");
  });

  it("subject names and progress tags in family words", () => {
    expect(subjectName("MATHEMATICS")).toBe("Maths") // R2-10: the word the student sees;
    expect(subjectName("ENGLISH")).toBe("English");
    expect(progressTag(-1.4)).toBe("help");
    expect(progressTag(-0.5)).toBe("on");
    expect(progressTag(1.2)).toBe("ahead");
  });
});

describe("term line", () => {
  it("school terms 1–4 of this year (R2-4: NSW default); past terms end at the term end, this term at now, later terms null", () => {
    const terms = termPoints(NOW, TZ, null);
    expect(terms.map((t) => t.label)).toEqual(["Term 1", "Term 2", "Term 3", "Term 4"]);
    expect(terms[3].at).toEqual(NOW);
    expect(terms[2].at!.toISOString()).toBe("2026-09-25T13:59:59.999Z");
    const early = termPoints(new Date("2026-05-10T00:00:00Z"), TZ, null);
    expect(early[2].at).toBeNull();
    expect(early[3].at).toBeNull();
  });

  it("levelByTerm: latest placement change on or before each term end", () => {
    const terms = termPoints(NOW, TZ, null);
    const levels = levelByTerm(
      [
        { at: new Date("2026-05-01T00:00:00Z"), year: "Year 3" },
        { at: new Date("2026-11-01T00:00:00Z"), year: "Year 4" },
        { at: new Date("2026-08-01T00:00:00Z"), year: null }, // unknown label keeps the last known level
      ],
      terms,
    );
    expect(levels).toEqual([null, 3, 3, 4]);
  });

  it("expectedByTerm: the school year, the same all year (R2-4), not changing on the birthday", () => {
    const terms = termPoints(NOW, TZ, null);
    const dob = new Date("2016-06-15T00:00:00Z"); // 9 until mid-June 2026, then 10; Foundation 2021 → Year 5 all 2026
    expect(expectedByTerm({ dateOfBirth: dob, foundationYear: null }, terms, 2026)).toEqual([5, 5, 5, 5]);
    expect(expectedByTerm({ dateOfBirth: dob, foundationYear: 2022 }, terms, 2026)).toEqual([4, 4, 4, 4]);
  });
});

describe("labels", () => {
  it("dayLabel: Today, else weekday day month in centre time", () => {
    expect(dayLabel(new Date("2026-12-01T20:00:00Z"), NOW, TZ)).toBe("Today");
    expect(dayLabel(new Date("2026-11-30T05:00:00Z"), NOW, TZ)).toBe("Mon 30 Nov");
  });

  it("dayMonth", () => {
    expect(dayMonth(new Date("2026-11-18T05:00:00Z"), TZ)).toBe("18 Nov");
  });

  it("whenLabel: day and time", () => {
    expect(whenLabel(new Date("2026-12-07T05:00:00Z"), TZ)).toBe("Mon 7 Dec · 4:00 pm");
  });

  it("mode, fraction", () => {
    expect(modeLabel("PHYSICAL")).toBe("In room");
    expect(modeLabel("ONLINE")).toBe("Online");
    expect(termFigure(11, 12, "No sessions marked this term")).toBe("11 / 12");
  });
});

describe("WF-12: empty figures say what they mean", () => {
  it("no homework set → says so, not a dash", () => {
    expect(termFigure(0, 0, "No homework set this term")).toBe("No homework set this term");
    expect(termFigure(0, 3, "No homework set this term")).toBe("0 / 3");
  });
});

describe("WF-12: the level story agrees with the current level", () => {
  const promoted = { id: "h2", change: "Changed by the centre", from: "Year 3", to: "Year 4", when: "2 Dec 2026", reason: null };
  const placed = { id: "h1", change: "Placed", from: null, to: "Year 3", when: "3 Jun 2026", reason: null };

  it("names a change by its direction", () => {
    const story = levelStory("Year 4", [promoted, placed]);
    expect(story.map((c) => c.change)).toEqual(["Moved up", "Placed"]);
    expect(latestChange(story)).toBe("Moved up from Year 3 · 2 Dec 2026");
  });

  it("a demotion after a promotion is shown as a level change, not silently", () => {
    const story = levelStory("Year 3", [promoted, placed]);
    expect(story[0]).toMatchObject({ change: "Moved back", from: "Year 4", to: "Year 3", when: null });
    expect(latestChange(story)).toBe("Moved back from Year 4");
  });

  it("a recorded move back reads as one", () => {
    const back = { id: "h3", change: "Changed by the centre", from: "Year 4", to: "Year 3", when: "5 Dec 2026", reason: "Reassessed" };
    const story = levelStory("Year 3", [back, promoted, placed]);
    expect(story).toHaveLength(3);
    expect(story[0].change).toBe("Moved back");
  });

  it("only a first placement → no latest change line", () => {
    expect(latestChange(levelStory("Year 3", [placed]))).toBeNull();
    expect(latestChange(levelStory("Year 3", []))).toBeNull();
  });
});

describe("yearAxis", () => {
  it("one Year of room either side, floored at Foundation; null with no values", () => {
    expect(yearAxis([3, null, 4, 5])).toEqual({ min: 2, max: 6 });
    expect(yearAxis([0, 1])).toEqual({ min: 0, max: 2 });
    expect(yearAxis([null])).toBeNull();
  });
});
