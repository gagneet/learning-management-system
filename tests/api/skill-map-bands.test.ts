// @featuretrace:skill-map — CUR-12: Science, Reading, Writing and STEM band lessons as Skill Map steps with v9.0 codes.
// Layer: test
// Data flow: tests → BAND_STEPS / bandStepFor / bandCodeProblem / codeSpan / bandStepRows / platformPlanErrors (global)
// Related: lib/curriculum/bands.ts
//          prisma/seed-level-exercises.ts
import { AC9_ATTRIBUTION, codeSpan, describeCode, isKnownCode } from "@/lib/curriculum/ac9";
import { BAND_MAP, BAND_STEPS, BAND_SUBJECTS, bandCodeProblem, bandFor, bandStepCode, bandStepFor } from "@/lib/curriculum/bands";
import { platformPlanErrors } from "@/lib/curriculum/lesson-plan";
import { stepCode, yearForAge } from "@/lib/curriculum/terms";
import { bandStepRows, contentLessons, type ContentSubject } from "@/prisma/seed-level-exercises";
import { PLAN } from "./lesson-plan.fixture";

const AGES = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

describe("codes outside Mathematics and English", () => {
  it("knows the Science and Technologies codes the band steps cite, with ACARA's wording", () => {
    expect(describeCode("AC9SFU01")).toMatch(/^observe external features of plants and animals/);
    expect(describeCode("AC9S10U01")).toMatch(/meiosis and mitosis/);
    expect(describeCode("AC9TDE2P02")).toMatch(/^use materials, components, tools, equipment and techniques/);
    expect(isKnownCode("AC9S4U99")).toBe(false);
    expect(isKnownCode("ACSSU002")).toBe(false); // v8.4
    expect(AC9_ATTRIBUTION).toMatch(/CC BY 4\.0/);
  });

  it("reads the years a code covers; Technologies codes cover two years", () => {
    expect(codeSpan("AC9SFU01")).toEqual({ from: 0, to: 0 });
    expect(codeSpan("AC9S10U01")).toEqual({ from: 10, to: 10 });
    expect(codeSpan("AC9E7LY05")).toEqual({ from: 7, to: 7 });
    expect(codeSpan("AC9M7SP02")).toEqual({ from: 7, to: 7 });
    expect(codeSpan("AC9TDE2P02")).toEqual({ from: 1, to: 2 });
    expect(codeSpan("AC9TDEFK01")).toEqual({ from: 0, to: 0 });
    expect(codeSpan("AC9TDI10P04")).toEqual({ from: 9, to: 10 });
    expect(codeSpan("ACSSU002")).toBeNull();
  });
});

describe("band steps", () => {
  it("has one step per seeded band lesson: 6 Science, Reading and Writing, 5 STEM, in each of four bands", () => {
    const count = (s: string) => BAND_STEPS.filter((b) => b.subject === s).length;
    expect([count("SCIENCE"), count("READING"), count("WRITING"), count("STEM")]).toEqual([24, 24, 24, 20]);
    for (const subject of BAND_SUBJECTS)
      for (const age of AGES) {
        const year = yearForAge(age);
        const lessons = contentLessons(subject, age);
        expect(lessons.map((_, i) => bandStepFor(subject, year, i)).every(Boolean), `${subject} age ${age}`).toBe(true);
        expect(bandStepFor(subject, year, lessons.length), `${subject} age ${age}`).toBeUndefined();
      }
  });

  it("codes are unique and follow the Skill Map pattern with the band's first year", () => {
    const codes = BAND_STEPS.map(bandStepCode);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes).toContain("SC-BIO-FA");
    expect(bandStepCode(BAND_STEPS.find((s) => s.subject === "STEM" && s.band.from === 9)!)).toMatch(/^ST-[A-Z]+-9[A-Z]$/);
    expect(stepCode("READING", "COMP", 3, "A")).toBe("RD-COMP-3A");
    // a topic used twice in a band gets B the second time
    const youngPhys = BAND_STEPS.filter((s) => s.subject === "SCIENCE" && s.band.from === 0 && s.topic === "PHYS").map(bandStepCode);
    expect(youngPhys).toEqual(["SC-PHYS-FA", "SC-PHYS-FB"]);
  });

  it("every code is a real v9.0 code for the step's subject and band", () => {
    for (const s of BAND_STEPS) {
      expect(s.codes.length, bandStepCode(s)).toBeGreaterThan(0);
      for (const c of s.codes) expect(bandCodeProblem(s, c), `${bandStepCode(s)} ${c}`).toBeNull();
    }
  });

  it("every topic belongs to a strand of its subject", () => {
    for (const s of BAND_STEPS) {
      const topic = BAND_MAP[s.subject].topics.find((t) => t.code === s.topic);
      expect(topic, bandStepCode(s)).toBeDefined();
      expect(BAND_MAP[s.subject].strands.some((st) => st.code === topic!.strand)).toBe(true);
    }
  });

  it("Science topics are ACARA's sub-strands, matching each lesson's strand", () => {
    for (const age of [5, 8, 11, 14])
      contentLessons("SCIENCE", age).forEach((l, i) => {
        const s = bandStepFor("SCIENCE", yearForAge(age), i)!;
        expect(BAND_MAP.SCIENCE.topics.find((t) => t.code === s.topic)?.title).toBe(l.strand);
      });
  });

  it("refuses a code from another subject, an unknown code, and one far outside the band", () => {
    const sc = { subject: "SCIENCE" as const, band: { from: 3, to: 5 } };
    expect(bandCodeProblem(sc, "AC9M4M01")).toMatch(/not a code for SCIENCE/);
    expect(bandCodeProblem(sc, "AC9S9U01")).toMatch(/outside/);
    expect(bandCodeProblem(sc, "AC9S4U99")).toMatch(/not an Australian Curriculum/);
    expect(bandCodeProblem({ subject: "READING", band: { from: 0, to: 2 } }, "AC9SFU01")).toMatch(/not a code for READING/);
  });

  it("allows the year either side of a band, and Science, Maths and Technologies codes for STEM", () => {
    expect(bandCodeProblem({ subject: "SCIENCE", band: { from: 3, to: 5 } }, "AC9S6U02")).toBeNull();
    const stem = { subject: "STEM" as const, band: { from: 0, to: 2 } };
    for (const c of ["AC9TDE2P02", "AC9M1M02", "AC9SFU02"]) expect(bandCodeProblem(stem, c)).toBeNull();
    expect(bandCodeProblem(stem, "AC9EFLY11")).toMatch(/not a code for STEM/);
  });

  it("a Year 1 and a Year 2 lesson of the same band share one step", () => {
    expect(bandStepFor("WRITING", 1, 0)).toBe(bandStepFor("WRITING", 2, 0));
    expect(bandStepFor("WRITING", 3, 0)).not.toBe(bandStepFor("WRITING", 2, 0));
    expect(bandFor(10)).toEqual({ from: 9, to: 10 });
    expect(bandFor(11)).toBeNull();
  });
});

describe("seed rows for the band steps", () => {
  it("one row per step, titled and with a goal from the seeded lesson, numbered by lesson", () => {
    const rows = bandStepRows();
    expect(rows).toHaveLength(BAND_STEPS.length);
    const first = rows.find((r) => r.code === "SC-BIO-FA")!;
    expect(first).toMatchObject({ subject: "SCIENCE", year: 0, sequenceOrder: 1, title: contentLessons("SCIENCE", 5)[0].title });
    expect(first.goal.length).toBeGreaterThan(5);
    for (const subject of BAND_SUBJECTS as ContentSubject[])
      expect(rows.filter((r) => r.subject === subject && r.year === 3).map((r) => r.sequenceOrder)).toEqual(
        contentLessons(subject, 8).map((_, i) => i + 1),
      );
  });
});

describe("lesson plans for band steps", () => {
  it("accepts a plan keyed by a band step code and refuses an unknown one", () => {
    expect(platformPlanErrors({ "SC-BIO-FA": PLAN })).toEqual([]);
    expect(platformPlanErrors({ "SC-BIO-FZ": PLAN }).join()).toMatch(/SC-BIO-FZ/);
  });
});
