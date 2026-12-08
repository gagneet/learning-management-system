// Seeded level-lesson exercises must be answerable: every item grades full marks with its own key,
// students never see the key, and harder levels get bigger numbers.
import { CONTENT_SUBJECTS, contentLessons, lessonDescription, levelExercises, scienceLessons, SCIENCE_LESSONS_PER_LEVEL } from "@/prisma/seed-level-exercises";
import type { ContentSubject, LevelExercise } from "@/prisma/seed-level-exercises";
import { gradeAnswers, publicQuestions } from "@/lib/exercises";

type Key = { questionIndex: number; answer: number | string };

const AGES = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const all = AGES.flatMap((age) =>
  (["ENGLISH", "MATHEMATICS", "SCIENCE", "READING", "WRITING"] as const).flatMap((subject) =>
    [0, 1, 2, 3, 4, 5].flatMap((lessonIndex) => levelExercises(subject, age, lessonIndex).map((e) => ({ age, subject, e }))),
  ),
);

it("gives every level lesson at least one auto-gradable exercise", () => {
  for (const age of AGES)
    for (const subject of ["ENGLISH", "MATHEMATICS", "SCIENCE"] as const)
      for (let i = 0; i < 6; i++) {
        const list = levelExercises(subject, age, i);
        expect(list.length).toBeGreaterThan(0);
        expect(list.every((e) => e.isAutoGradable)).toBe(true);
      }
});

it("grades full marks when answered with the exercise's own key", () => {
  for (const { e } of all) {
    const key = e.expectedAnswers as Key[];
    const answers = key.map((k) =>
      e.exerciseType === "MULTIPLE_CHOICE" ? { questionIndex: k.questionIndex, selectedOption: k.answer } : { questionIndex: k.questionIndex, answer: String(k.answer) },
    );
    expect(gradeAnswers(e.exerciseType, e.expectedAnswers, answers, e.maxScore)).toBe(e.maxScore);
  }
});

it("never puts the answer key into what students see", () => {
  for (const { e } of all) {
    for (const q of publicQuestions(e.questions)) expect(Object.keys(q).sort()).toEqual(q.options ? ["options", "question"] : ["question"]);
  }
});

it("takes English and Maths from the Skill Map: a Quick Check per step, none past the last step or outside F–10", () => {
  for (const age of AGES) {
    expect(levelExercises("MATHEMATICS", age, 0)[0].title).toMatch(/^Quick Check: /);
    expect(levelExercises("ENGLISH", age, 5)).toHaveLength(1);
    expect(levelExercises("ENGLISH", age, 6)).toEqual([]);
    expect(levelExercises("MATHEMATICS", age, 10)).toEqual([]);
  }
  expect(levelExercises("MATHEMATICS", 4, 0)).toEqual([]);
  expect(levelExercises("MATHEMATICS", 16, 0)).toEqual([]);
});

describe("WF-7b: Science level lessons", () => {
  it("every seeded age 5–15 has at least 6 Science lessons with a title, strand and objectives", () => {
    expect(SCIENCE_LESSONS_PER_LEVEL).toBeGreaterThanOrEqual(6);
    for (const age of AGES) {
      const lessons = scienceLessons(age);
      expect(lessons).toHaveLength(SCIENCE_LESSONS_PER_LEVEL);
      for (const l of lessons) {
        expect(l.title.length).toBeGreaterThan(5);
        expect(l.strand).toMatch(/^(Biological|Chemical|Earth and space|Physical) sciences$|^Science inquiry$/);
        expect(l.objectives.length).toBeGreaterThan(0);
      }
    }
  });

  it("bands follow the Australian year levels: F–2, 3–5, 6–8, 9–10 get different lessons", () => {
    const titles = (age: number): string => scienceLessons(age).map((l) => l.title).join("|");
    expect(titles(5)).toBe(titles(7));
    expect(titles(8)).toBe(titles(10));
    expect(titles(11)).toBe(titles(13));
    expect(titles(14)).toBe(titles(15));
    expect(new Set([titles(5), titles(8), titles(11), titles(14)]).size).toBe(4);
  });

  const science = all.filter((x) => x.subject === "SCIENCE").map((x) => x.e);

  it("keys the option the content lists as correct, wherever it lands", () => {
    for (const age of AGES)
      scienceLessons(age).forEach((l, i) => {
        const [e] = levelExercises("SCIENCE", age, i);
        l.questions.forEach(([, [correct]], q) => {
          const key = (e.expectedAnswers as Key[])[q].answer as number;
          expect(e.questions[q].options?.[key]).toBe(correct);
        });
      });
  });

  it("edge: options are distinct, and the answer is not always the first option", () => {
    for (const e of science) for (const q of e.questions) expect(new Set(q.options).size).toBe(q.options?.length);
    const positions = new Set(science.flatMap((e) => (e.expectedAnswers as Key[]).map((k) => k.answer)));
    expect(positions.size).toBeGreaterThan(1);
  });

  it("negative: a wrong option scores below full marks", () => {
    const e = science[0];
    const answers = (e.expectedAnswers as Key[]).map((k) => ({ questionIndex: k.questionIndex, selectedOption: ((k.answer as number) + 1) % 3 }));
    expect(gradeAnswers(e.exerciseType, e.expectedAnswers, answers, e.maxScore)).toBe(0);
  });
});

describe("WF-7c: Reading, Writing and STEM level lessons", () => {
  const subjects = ["READING", "WRITING", "STEM"] as const;
  const perAge = { READING: 6, WRITING: 6, STEM: 5 } as const;
  const exercisesOf = (subject: ContentSubject): LevelExercise[] =>
    AGES.flatMap((age) => contentLessons(subject, age).flatMap((_, i) => levelExercises(subject, age, i)));

  it("seeds Science, Reading, Writing and STEM through one list", () => {
    expect([...CONTENT_SUBJECTS].sort()).toEqual(["READING", "SCIENCE", "STEM", "WRITING"]);
  });

  it("every age 5–15 has 6 Reading and 6 Writing lessons and 5 STEM projects, with title, strand and objectives", () => {
    for (const subject of subjects)
      for (const age of AGES) {
        const lessons = contentLessons(subject, age);
        expect(lessons).toHaveLength(perAge[subject]);
        for (const l of lessons) {
          expect(l.title.length).toBeGreaterThan(5);
          expect(l.strand.length).toBeGreaterThan(3);
          expect(l.objectives.length).toBeGreaterThan(0);
          expect(l.questions).toHaveLength(3);
        }
      }
  });

  it("bands: same lessons within F–2, 3–5, 6–8 and different lessons across them", () => {
    for (const subject of subjects) {
      const titles = (age: number): string => contentLessons(subject, age).map((l) => l.title).join("|");
      expect(titles(5)).toBe(titles(7));
      expect(titles(8)).toBe(titles(10));
      expect(titles(11)).toBe(titles(13));
      expect(titles(14)).toBe(titles(15));
    expect(new Set([titles(5), titles(8), titles(11), titles(14)]).size).toBe(4);
    }
  });

  it("edge: no duplicated title or question within a subject band", () => {
    for (const subject of subjects)
      for (const age of [5, 8, 11]) {
        const lessons = contentLessons(subject, age);
        expect(new Set(lessons.map((l) => l.title)).size).toBe(lessons.length);
        const qs = lessons.flatMap((l) => l.questions.map(([q]) => q));
        expect(new Set(qs).size).toBe(qs.length);
      }
  });

  it("every exercise grades full marks with its own key, and the key is the option the content lists as correct", () => {
    for (const subject of subjects)
      for (const age of AGES)
        contentLessons(subject, age).forEach((l, i) => {
          const [e] = levelExercises(subject, age, i);
          expect(e.isAutoGradable).toBe(true);
          const key = e.expectedAnswers as Key[];
          l.questions.forEach(([, [correct]], q) => expect(e.questions[q].options?.[key[q].answer as number]).toBe(correct));
          const answers = key.map((k) => ({ questionIndex: k.questionIndex, selectedOption: k.answer }));
          expect(gradeAnswers(e.exerciseType, e.expectedAnswers, answers, e.maxScore)).toBe(e.maxScore);
        });
  });

  it("negative: answering every question with a wrong option scores 0", () => {
    for (const subject of subjects)
      for (const e of exercisesOf(subject)) {
        const answers = (e.expectedAnswers as Key[]).map((k) => ({ questionIndex: k.questionIndex, selectedOption: ((k.answer as number) + 1) % 3 }));
        expect(gradeAnswers(e.exerciseType, e.expectedAnswers, answers, e.maxScore)).toBe(0);
      }
  });

  it("never sends the key; options are distinct; the answer is not always first", () => {
    for (const subject of subjects) {
      const list = exercisesOf(subject);
      for (const e of list) {
        for (const q of publicQuestions(e.questions)) expect(Object.keys(q).sort()).toEqual(["options", "question"]);
        for (const q of e.questions) expect(new Set(q.options).size).toBe(q.options?.length);
      }
      const positions = new Set(list.flatMap((e) => (e.expectedAnswers as Key[]).map((k) => k.answer)));
      expect(positions).toEqual(new Set([0, 1, 2]));
    }
  });

  it("Writing descriptions say the main task is a written piece marked by the tutor; STEM ones carry the project", () => {
    for (const age of AGES) {
      contentLessons("WRITING", age).forEach((l, i) => {
        expect(l.task?.length).toBeGreaterThan(10);
        expect(lessonDescription("WRITING", "Year 4", i, l)).toMatch(/Main task: .+ a written piece marked by the tutor/);
      });
      contentLessons("STEM", age).forEach((l, i) => {
        expect(l.task?.length).toBeGreaterThan(10);
        expect(lessonDescription("STEM", "Year 4", i, l)).toContain(`Project: ${l.task}`);
      });
    }
  });

  it("negative: Reading and Science descriptions do not claim tutor marking", () => {
    for (const subject of ["READING", "SCIENCE"] as const) {
      const d = lessonDescription(subject, "Year 4", 0, contentLessons(subject, 9)[0]);
      expect(d).toBe(`Lesson 1 of the ${subject.toLowerCase()} curriculum for Year 4 (${contentLessons(subject, 9)[0].strand}).`);
    }
  });
});
