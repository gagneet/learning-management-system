// What the seed writes from the Skill Map: at least five lessons for every level in English and Mathematics, each
// tied to its step and curriculum code, with an exercise behind it and a Level Test at the end of every level.
import { ALL_STEPS } from "@/lib/curriculum";
import { isKnownCode } from "@/lib/curriculum/ac9";
import { codeOf } from "@/lib/curriculum/skill-map";
import { CONTENT_SUBJECTS, contentLessons } from "@/prisma/seed-level-exercises";
import { levelTestRows, skillExercise, skillLessons } from "@/prisma/seed-curriculum";

const AGES = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const SUBJECTS = ["ENGLISH", "MATHEMATICS"] as const;

describe("level lessons from the Skill Map", () => {
  it("every level has 5 to 10 lessons in every subject, STEM included", () => {
    for (const age of AGES) {
      for (const subject of SUBJECTS) {
        const n = skillLessons(subject, age).length;
        expect(n, `${subject} age ${age}`).toBeGreaterThanOrEqual(5);
        expect(n, `${subject} age ${age}`).toBeLessThanOrEqual(10);
      }
      for (const subject of CONTENT_SUBJECTS) {
        const n = contentLessons(subject, age).length;
        expect(n, `${subject} age ${age}`).toBeGreaterThanOrEqual(5);
        expect(n, `${subject} age ${age}`).toBeLessThanOrEqual(10);
      }
    }
  });

  it("numbers lessons 1..n and names the step, the year and a real curriculum code", () => {
    const stepCodes = new Set(ALL_STEPS.map(codeOf));
    for (const age of AGES)
      for (const subject of SUBJECTS) {
        const lessons = skillLessons(subject, age);
        expect(lessons.map((l) => l.lessonNumber)).toEqual(lessons.map((_, i) => i + 1));
        for (const l of lessons) {
          expect(stepCodes.has(l.stepCode)).toBe(true);
          expect(l.title.startsWith(age === 5 ? "Foundation — " : `Year ${age - 5} — `), l.title).toBe(true);
          expect(isKnownCode(l.curriculumCode)).toBe(true);
          expect(l.description).toContain(l.stepCode);
          expect(l.description).toContain(l.curriculumCode);
          expect(l.strandArea.length).toBeGreaterThan(0);
          expect(l.difficultyScore).toBeGreaterThan(0);
          expect(l.difficultyScore).toBeLessThanOrEqual(100);
          expect(l.learningObjectives).toHaveLength(1);
        }
      }
  });

  it("does not repeat a lesson title anywhere (R2-13: a Year 8 student never gets 'Phonics')", () => {
    const titles = AGES.flatMap((age) => SUBJECTS.flatMap((s) => skillLessons(s, age).map((l) => l.title)));
    expect(new Set(titles).size).toBe(titles.length);
    expect(skillLessons("ENGLISH", 13).some((l) => /phonics|sight words/i.test(l.title))).toBe(false);
  });

  it("puts an auto-gradable exercise behind every lesson", () => {
    for (const age of AGES)
      for (const subject of SUBJECTS)
        skillLessons(subject, age).forEach((l, i) => {
          const e = skillExercise(subject, age, i);
          expect(e, l.title).not.toBeNull();
          expect(e?.isAutoGradable).toBe(true);
          expect(e?.questions).toHaveLength(4);
          expect(e?.expectedAnswers).toHaveLength(4);
          expect(["MULTIPLE_CHOICE", "NUMERICAL"]).toContain(e?.exerciseType);
        });
  });

  it("gives nothing outside Foundation–Year 10 or past the last lesson", () => {
    expect(skillLessons("MATHEMATICS", 4)).toEqual([]);
    expect(skillLessons("ENGLISH", 16)).toEqual([]);
    expect(skillExercise("ENGLISH", 8, 6)).toBeNull();
    expect(skillExercise("ENGLISH", 8, -1)).toBeNull();
    expect(skillExercise("MATHEMATICS", 99, 0)).toBeNull();
  });
});

describe("Level Tests", () => {
  const map = Object.fromEntries(AGES.map((a) => [`${a}-1`, `age-${a}`]));

  it("makes one test per level and subject, so no level is left without one (R2-1)", () => {
    const rows = levelTestRows(map);
    expect(rows).toHaveLength(AGES.length * 2);
    expect(new Set(rows.map((r) => `${r.assessmentAgeId}|${r.subject}`)).size).toBe(rows.length);
    for (const r of rows) {
      const qs = r.questions as { marks: number }[];
      expect(r.totalMarks).toBe(qs.reduce((n, q) => n + q.marks, 0));
      expect(r.centreId).toBeUndefined(); // platform test
      expect(r.isAutoGraded).toBe(true);
    }
  });

  it("skips levels that are not seeded", () => {
    expect(levelTestRows({})).toEqual([]);
    expect(levelTestRows({ "8-1": "x", "99-1": "y" })).toHaveLength(2);
  });
});
