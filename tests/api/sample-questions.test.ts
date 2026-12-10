// @featuretrace:marketing-site — WEB-5: Try a question on the home page — one real Quick Check item per subject and year, checked on the server.
// Layer: test
// Related: lib/marketing/sample-questions.ts, components/marketing/TryAQuestion.tsx
import { ALL_STEPS } from "@/lib/curriculum";
import { stepsFor } from "@/lib/curriculum/skill-map";
import { YEAR_LEVELS } from "@/lib/curriculum/terms";
import { SAMPLE_QUESTIONS, checkSample } from "@/lib/marketing/sample-questions";

const key = (subject: "MATHEMATICS" | "ENGLISH", year: number) => {
  const step = stepsFor(ALL_STEPS, subject, year).find((s) => !s.passage)!;
  return step.items(0).find((i) => !i.options || i.answer !== 0) ?? step.items(0)[0];
};

describe("SAMPLE_QUESTIONS", () => {
  it("has one question for every subject and year, Foundation to Year 10", () => {
    for (const subject of ["MATHEMATICS", "ENGLISH"] as const) {
      for (const year of YEAR_LEVELS) expect(SAMPLE_QUESTIONS.find((q) => q.subject === subject && q.year === year)?.question).toBeTruthy();
    }
    expect(SAMPLE_QUESTIONS).toHaveLength(22);
  });
  it("never puts the right option first", () => {
    const fromKey = (subject: "MATHEMATICS" | "ENGLISH", year: number) => key(subject, year);
    for (const q of SAMPLE_QUESTIONS.filter((x) => x.options)) {
      expect(q.question).toBe(fromKey(q.subject, q.year).question);
      expect(fromKey(q.subject, q.year).answer).not.toBe(0);
    }
  });
  it("carries no answer key, hint or explanation to the page", () => {
    const json = JSON.stringify(SAMPLE_QUESTIONS);
    for (const field of ['"answer"', '"hint"', '"explanation"', '"correctAnswer"', '"expectedAnswers"']) expect(json).not.toContain(field);
  });
});

describe("checkSample", () => {
  it("a right answer gets the worked explanation", () => {
    const item = key("MATHEMATICS", 3);
    const answer = String(item.answer);
    const r = checkSample("MATHEMATICS", 3, answer);
    expect(r).toEqual({ correct: true, message: item.explanation });
  });
  it("a wrong answer gets the hint, never the answer", () => {
    const item = key("ENGLISH", 2);
    const wrong = item.options ? String((item.answer + 1) % item.options.length) : "-99999";
    const r = checkSample("ENGLISH", 2, wrong);
    expect(r).toEqual({ correct: false, message: item.hint });
  });
  it("refuses an unknown subject or year, and a blank answer", () => {
    expect(checkSample("SCIENCE", 3, "1")).toBeNull();
    expect(checkSample("MATHEMATICS", 11, "1")).toBeNull();
    expect(checkSample("MATHEMATICS", 3, "  ")).toBeNull();
  });
});
