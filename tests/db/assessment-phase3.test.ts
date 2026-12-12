/**
 * Phase 3 — Assessment Engine: seed expectations against the real rules.
 *
 * Every rule comes from the app (`lib/assessment-grid.ts`, `lib/academic/promotion-attempt.ts`) or the seed modules,
 * so a change to either breaks these tests. Outcome edges live in tests/api/paper-level-test.test.ts and band
 * edges in tests/api/assessment-grid.test.ts.
 */
import { ageBand, ageGap, type AgeBand } from "@/lib/assessment-grid";
import { outcomeFor } from "@/lib/academic/promotion-attempt";
import { CONTENT_SUBJECTS, contentLessons } from "@/prisma/seed-level-exercises";
import { levelTestRows, skillLessons } from "@/prisma/seed-curriculum";

// Chronological ages of the Phase 3 demo students (prisma/seed.ts) and the band each placement should land in.
const CHRONO_AGE: Record<string, number> = {
  "Jane Student": 9.7,
  "Alex Thompson": 10.5,
  "Michael Lee": 11.3,
  "Sophia Patel": 8.2,
};

const EXPECTED_PLACEMENTS: Array<{ student: string; subject: string; ageYear: number; expectedBand: AgeBand }> = [
  { student: "Jane Student", subject: "ENGLISH", ageYear: 8, expectedBand: "BELOW" },
  { student: "Jane Student", subject: "MATHEMATICS", ageYear: 10, expectedBand: "ON_LEVEL" },
  { student: "Jane Student", subject: "SCIENCE", ageYear: 9, expectedBand: "SLIGHTLY_BELOW" },
  { student: "Alex Thompson", subject: "ENGLISH", ageYear: 9, expectedBand: "BELOW" },
  { student: "Alex Thompson", subject: "MATHEMATICS", ageYear: 11, expectedBand: "ABOVE" },
  { student: "Michael Lee", subject: "ENGLISH", ageYear: 8, expectedBand: "SIGNIFICANTLY_BELOW" },
  { student: "Michael Lee", subject: "MATHEMATICS", ageYear: 10, expectedBand: "BELOW" },
  { student: "Sophia Patel", subject: "ENGLISH", ageYear: 8, expectedBand: "ON_LEVEL" },
  { student: "Sophia Patel", subject: "MATHEMATICS", ageYear: 9, expectedBand: "ABOVE" },
];

describe("Age band of each seeded placement", () => {
  test.each(EXPECTED_PLACEMENTS)("$student — $subject @ $ageYear yr = $expectedBand", ({ student, ageYear, expectedBand }) => {
    // ageMonth = 1 as per seed
    expect(ageBand(ageGap(CHRONO_AGE[student], ageYear, 1))).toBe(expectedBand);
  });
});

describe("Promotion Test Seed Shape", () => {
  const [row] = levelTestRows({ "8-1": "age-8" }).filter((r) => r.subject === "ENGLISH");

  test("Year 3 English Level Test has the shape the seed creates", () => {
    expect(row, "seed must build a Year 3 English Level Test").toBeDefined();
    const questions = row.questions as { id: string; marks: number; type: string; correctAnswer: string }[];

    expect(row.title).toBe("Level Test: English, Year 3");
    expect(row.assessmentAgeId).toBe("age-8");
    expect(row.passingScore).toBe(70);
    expect(row.excellenceScore).toBe(90);
    expect(row.isAutoGraded).toBe(true);
    expect(questions).toHaveLength(12); // two from each of the level's six steps
    expect(questions.reduce((a, q) => a + q.marks, 0)).toBe(row.totalMarks);
  });

  test("Jane's seeded promotion attempt (10 of 12) promotes under the seeded marks", () => {
    expect(row, "seed must build a Year 3 English Level Test").toBeDefined();
    expect(outcomeFor((10 / 12) * 100, row)).toBe("PROMOTED");
  });
});

describe("Assessment Age Level Seed Shape", () => {
  // Foundation (5) to Year 10 (15), one level per year
  const AGE_YEARS = Array.from({ length: 11 }, (_, i) => 5 + i);

  test("lesson count: 11 levels × (Skill Map lessons for English and Maths + 6 each for Science, Reading, Writing + 5 STEM projects) = 408 total", () => {
    const total = AGE_YEARS.reduce(
      (sum, ageYear) =>
        sum +
        skillLessons("ENGLISH", ageYear).length +
        skillLessons("MATHEMATICS", ageYear).length +
        CONTENT_SUBJECTS.reduce((n, s) => n + contentLessons(s, ageYear).length, 0),
      0,
    );
    expect(total).toBe(66 + 89 + 11 * (6 * 3 + 5));
    expect(total).toBe(408);
  });
});
