// Seeded level-lesson exercises must be answerable: every item grades full marks with its own key,
// students never see the key, and harder levels get bigger numbers.
import { levelExercises } from "@/prisma/seed-level-exercises";
import { gradeAnswers, publicQuestions } from "@/lib/exercises";

type Key = { questionIndex: number; answer: number | string };

const AGES = [5, 6, 7, 8, 9, 10, 11, 12, 13];
const all = AGES.flatMap((age) =>
  (["ENGLISH", "MATHEMATICS"] as const).flatMap((subject) =>
    [0, 1, 2, 3, 4, 5].flatMap((lessonIndex) => levelExercises(subject, age, lessonIndex).map((e) => ({ age, subject, e }))),
  ),
);

it("gives every level lesson at least one auto-gradable exercise", () => {
  for (const age of AGES)
    for (const subject of ["ENGLISH", "MATHEMATICS"] as const)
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

it("scales maths numbers up with the level", () => {
  const biggest = (age: number): number =>
    Math.max(...levelExercises("MATHEMATICS", age, 1).flatMap((e) => (e.expectedAnswers as Key[]).map((k) => Number(k.answer))));
  expect(biggest(12)).toBeGreaterThan(biggest(6));
});
