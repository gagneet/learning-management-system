import { gradeAnswers, parseNumber, publicQuestions } from "@/lib/exercises";

describe("lib/exercises", () => {
  it("grades MCQ by questionIndex with equal shares of maxScore", () => {
    const key = [{ questionIndex: 0, answer: 1 }, { questionIndex: 1, answer: 0 }];
    expect(gradeAnswers("MULTIPLE_CHOICE", key, [{ questionIndex: 1, selectedOption: 0 }, { questionIndex: 0, selectedOption: 2 }], 20)).toBe(10);
    expect(gradeAnswers("MULTIPLE_CHOICE", key, [{ questionIndex: 0, selectedOption: 1 }, { questionIndex: 1, selectedOption: 0 }], 20)).toBe(20);
    // blank answer must not match option 0
    expect(gradeAnswers("MULTIPLE_CHOICE", key, [{ questionIndex: 1, answer: "" }], 20)).toBe(0);
  });

  it("grades fill-in-blank with variants, case-insensitively", () => {
    const key = [{ questionIndex: 0, answer: "sat", acceptableVariants: ["sits"] }];
    expect(gradeAnswers("FILL_IN_BLANK", key, [{ questionIndex: 0, answer: " SITS " }], 10)).toBe(10);
    expect(gradeAnswers("FILL_IN_BLANK", key, [{ questionIndex: 0, answer: "stood" }], 10)).toBe(0);
  });

  it("grades numerical answers including fractions, honouring legacy correctAnswer/points", () => {
    expect(parseNumber("3/4")).toBe(0.75);
    expect(parseNumber("1/0")).toBeNaN();
    const key = [{ questionIndex: 0, answer: "3/4" }, { correctAnswer: "0.4", points: 3 }];
    expect(gradeAnswers("NUMERICAL", key, [{ questionIndex: 0, answer: "0.75" }, { questionIndex: 1, answer: "2/5" }], 10)).toBe(8);
  });

  it("strips answer-key fields from questions", () => {
    const q = publicQuestions([{ question: "Q", options: ["a", "b"], correctIndex: 1, explanation: "x" }]);
    expect(q).toEqual([{ question: "Q", options: ["a", "b"] }]);
  });

  it("never scores above maxScore, even when explicit points add up to more", () => {
    const expected = [
      { questionIndex: 0, answer: "4", points: 15 },
      { questionIndex: 1, answer: "9", points: 15 },
    ];
    const answers = [
      { questionIndex: 0, answer: "4" },
      { questionIndex: 1, answer: "9" },
    ];
    expect(gradeAnswers("NUMERICAL", expected, answers, 20)).toBe(20);
  });
});
