// @featuretrace:tutor-students — My Students table: school year from age, average level gap, flags as words, the gap bar.
// Layer: test
// Related: lib/tutor-students.ts, components/tutoring/LevelGapBar.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { averageGap, levelBand, levelCards, schoolYearLabel, studentFlags, subjectShort } from "@/lib/tutor-students";
import { LevelGapBar } from "@/components/tutoring/LevelGapBar";

const NOW = new Date("2026-12-02T00:00:00Z");
const born = (y: number, m = 1) => new Date(Date.UTC(y, m - 1, 1));

describe("tutor students", () => {
  it("names the school year a child of this age is usually in", () => {
    expect(schoolYearLabel(born(2016, 6), null, 2026)).toBe("Year 5"); // turned 5 by 31 July 2021
    expect(schoolYearLabel(born(2021, 6), null, 2026)).toBe("Foundation");
    expect(schoolYearLabel(born(2000), null, 2026)).toBe("Year 12");
    expect(schoolYearLabel(null, null, 2026)).toBeNull();
    expect(schoolYearLabel(born(2016, 6), 2022, 2026)).toBe("Year 4"); // R2-4: the recorded school year wins
  });

  it("averages level minus age across subjects; no birthday or no placement is null", () => {
    // Age 10.5 (born June 2016). Levels 9.6 and 11.6 → −1.0 and +1.0 → 0.
    const dob = born(2016, 6);
    expect(averageGap(dob, [{ ageYear: 9, ageMonth: 6 }, { ageYear: 11, ageMonth: 6 }], NOW, "Australia/Sydney")).toBeCloseTo(0, 1);
    expect(averageGap(dob, [{ ageYear: 8, ageMonth: 6 }], NOW, "Australia/Sydney")).toBeCloseTo(-2, 1);
    expect(averageGap(null, [{ ageYear: 8, ageMonth: 6 }], NOW, "Australia/Sydney")).toBeNull();
    expect(averageGap(dob, [], NOW, "Australia/Sydney")).toBeNull();
  });

  it("raises flags as words, most urgent first", () => {
    const flags = studentFlags({ openHelp: 1, overdueHomework: 2, openCatchUps: 1, readyToPromote: true, absentLast: true });
    expect(flags.map((f) => f.label)).toEqual(["Asking for help", "2 homework overdue", "Absent last session", "1 catch-up open", "Ready to promote"]);
    expect(studentFlags({ openHelp: 0, overdueHomework: 0, openCatchUps: 0, readyToPromote: false, absentLast: false })).toEqual([]);
  });

  it("shortens tuition subjects for chips", () => {
    expect(subjectShort("MATHEMATICS")).toBe("Maths");
    expect(subjectShort("ENGLISH")).toBe("English");
    expect(subjectShort("READING")).toBe("Reading");
  });

  it("the gap bar is an image with the signed gap in words, never colour alone", () => {
    const html = renderToStaticMarkup(h(LevelGapBar, { gap: -1.2 }));
    expect(html).toContain('role="img"');
    expect(html).toContain("1.2 years behind");
    expect(html).toContain("−1.2");
    expect(renderToStaticMarkup(h(LevelGapBar, { gap: null }))).toContain("No level yet");
  });

  it("R2-1: one level card per subject, lessons out of (and capped at) the lessons the level has", () => {
    const age = (ageYear: number, ageMonth: number) => ({ displayLabel: `${ageYear}.${ageMonth}`, australianYear: "Year 4", ageYear, ageMonth });
    const cards = levelCards(
      [
        { subject: "MATHEMATICS", lessonsCompleted: 30, lessonsRequired: 6, readyForPromotion: true, status: "ACTIVE", currentAge: age(9, 6) },
        { subject: "ENGLISH", lessonsCompleted: 4, lessonsRequired: 6, readyForPromotion: false, status: "ACTIVE", currentAge: age(10, 6) },
      ],
      born(2016, 6),
      NOW,
      "Australia/Sydney",
    );
    expect(cards.map((c) => c.subject)).toEqual(["English", "Maths"]);
    expect(cards[1]).toMatchObject({ level: "9.6", done: 6, total: 6, ready: true, levelYear: "Year 4" });
    expect(cards[0]).toMatchObject({ done: 4, total: 6, ready: false });
    expect(cards[0].gap).toBeCloseTo(0, 1);
    expect(cards[1].gap).toBeCloseTo(-1, 1);
  });

  it("names the level band in words", () => {
    expect(levelBand(0.6)).toBe("Above level");
    expect(levelBand(0)).toBe("On level");
    expect(levelBand(-0.8)).toBe("Slightly below");
    expect(levelBand(-1.5)).toBe("Below level");
    expect(levelBand(-2.5)).toBe("Well below");
    expect(levelBand(null)).toBeNull();
  });
});

describe("tutorStudentWhere: one definition of a tutor's students (Home and My Students agree)", () => {
  it("counts students in the tutor's courses or in sessions the tutor runs, within the centre", async () => {
    const { tutorStudentWhere } = await import("@/lib/tutor-students");
    expect(tutorStudentWhere("t1", "c1")).toEqual({
      role: "STUDENT",
      centerId: "c1",
      OR: [
        { enrollments: { some: { course: { teacherId: "t1" } } } },
        { studentSessionEnrollments: { some: { session: { tutorId: "t1", status: { not: "CANCELLED" } } } } },
      ],
    });
  });
});
