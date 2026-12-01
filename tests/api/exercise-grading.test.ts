import { gradeAnswers, parseNumber, publicQuestions, reviewAnswers } from "@/lib/exercises";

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

  describe("reviewAnswers (what the tutor sees when marking)", () => {
    const mcq = {
      exerciseType: "MULTIPLE_CHOICE",
      questions: [{ question: "2 + 2?", options: ["3", "4", "5"] }, { question: "Pick red", options: ["red", "blue"] }],
      expectedAnswers: [{ questionIndex: 0, answer: 1 }, { questionIndex: 1, answer: 0 }],
    };

    it("pairs every question with the student's answer, the expected answer and whether it was right", () => {
      expect(reviewAnswers(mcq, [{ questionIndex: 0, selectedOption: 1 }, { questionIndex: 1, selectedOption: 1 }])).toEqual([
        { question: "2 + 2?", given: "4", expected: "4", correct: true },
        { question: "Pick red", given: "blue", expected: "red", correct: false },
      ]);
    });

    it("shows unanswered questions as blank and not correct", () => {
      expect(reviewAnswers(mcq, [])[0]).toEqual({ question: "2 + 2?", given: "", expected: "4", correct: false });
    });

    it("leaves correctness to the tutor for types that aren't auto-graded", () => {
      const sa = { exerciseType: "SHORT_ANSWER", questions: [{ question: "Why?" }], expectedAnswers: null };
      expect(reviewAnswers(sa, [{ questionIndex: 0, answer: "Because" }])).toEqual([{ question: "Why?", given: "Because", expected: "", correct: null }]);
    });

    it("agrees with gradeAnswers for numeric and fill-in answers", () => {
      const num = { exerciseType: "NUMERICAL", questions: [{ question: "Half?" }], expectedAnswers: [{ questionIndex: 0, answer: 0.5 }] };
      expect(reviewAnswers(num, [{ questionIndex: 0, answer: "1/2" }])[0].correct).toBe(true);
      const fib = { exerciseType: "FILL_IN_BLANK", questions: [{ question: "The cat ___" }], expectedAnswers: [{ questionIndex: 0, answer: "sat", acceptableVariants: ["sits"] }] };
      expect(reviewAnswers(fib, [{ questionIndex: 0, answer: "Sits" }])[0]).toMatchObject({ given: "Sits", expected: "sat", correct: true });
    });
  });
});
