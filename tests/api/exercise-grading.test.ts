// @featuretrace:exercise-item-check — Grading: whole submissions and one item at a time, never leaking the key.
// Layer: test
// Related: lib/exercises.ts
//          app/api/v1/exercises/[id]/check/route.ts
import type { Mock } from "vitest";
import { checkOneAnswer, gradeAnswers, parseNumber, publicQuestions, reviewAnswers } from "@/lib/exercises";
import { POST as checkItem } from "@/app/api/v1/exercises/[id]/check/route";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

vi.mock("@/lib/prisma", () => ({ prisma: { exerciseAttempt: { findUnique: vi.fn(), updateMany: vi.fn() } } }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));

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
        { question: "2 + 2?", given: "4", expected: "4", correct: true, tries: null },
        { question: "Pick red", given: "blue", expected: "red", correct: false, tries: null },
      ]);
    });

    it("shows unanswered questions as blank and not correct", () => {
      expect(reviewAnswers(mcq, [])[0]).toEqual({ question: "2 + 2?", given: "", expected: "4", correct: false, tries: null });
    });

    it("leaves correctness to the tutor for types that aren't auto-graded", () => {
      const sa = { exerciseType: "SHORT_ANSWER", questions: [{ question: "Why?" }], expectedAnswers: null };
      expect(reviewAnswers(sa, [{ questionIndex: 0, answer: "Because" }])).toEqual([{ question: "Why?", given: "Because", expected: "", correct: null, tries: null }]);
    });

    it("agrees with gradeAnswers for numeric and fill-in answers", () => {
      const num = { exerciseType: "NUMERICAL", questions: [{ question: "Half?" }], expectedAnswers: [{ questionIndex: 0, answer: 0.5 }] };
      expect(reviewAnswers(num, [{ questionIndex: 0, answer: "1/2" }])[0].correct).toBe(true);
      const fib = { exerciseType: "FILL_IN_BLANK", questions: [{ question: "The cat ___" }], expectedAnswers: [{ questionIndex: 0, answer: "sat", acceptableVariants: ["sits"] }] };
      expect(reviewAnswers(fib, [{ questionIndex: 0, answer: "Sits" }])[0]).toMatchObject({ given: "Sits", expected: "sat", correct: true });
    });
  });
});

describe("checkOneAnswer (one item, for the lesson player's Check button)", () => {
  const mcq = {
    exerciseType: "MULTIPLE_CHOICE",
    questions: [{ question: "2 + 2?", options: ["3", "4", "5"] }, { question: "Pick red", options: ["red", "blue"] }],
    expectedAnswers: [
      { questionIndex: 0, answer: 1, explanation: "Two and two more make four." },
      { questionIndex: 1, answer: 0, points: 0 },
    ],
  };

  it("marks a right answer correct and gives the server-side explanation", () => {
    expect(checkOneAnswer(mcq, 0, { selectedOption: 1 })).toEqual({ gradable: true, correct: true, explanation: "Two and two more make four." });
  });

  it("marks a wrong answer incorrect and withholds the explanation (it could reveal the key)", () => {
    expect(checkOneAnswer(mcq, 0, { selectedOption: 2 })).toEqual({ gradable: true, correct: false, explanation: null });
  });

  it("grades by questionIndex and ignores per-question points of 0", () => {
    expect(checkOneAnswer(mcq, 1, { selectedOption: 0 }).correct).toBe(true);
    expect(checkOneAnswer(mcq, 1, { selectedOption: 1 }).correct).toBe(false);
  });

  it("agrees with gradeAnswers for fractions and fill-in variants", () => {
    const num = { exerciseType: "NUMERICAL", questions: [{ question: "1/2 + 1/4" }], expectedAnswers: [{ answer: "3/4" }] };
    expect(checkOneAnswer(num, 0, { answer: "0.75" }).correct).toBe(true);
    const fib = { exerciseType: "FILL_IN_BLANK", questions: [{ question: "The cat ___" }], expectedAnswers: [{ questionIndex: 0, answer: "sat", acceptableVariants: ["sits"] }] };
    expect(checkOneAnswer(fib, 0, { answer: " Sits" }).correct).toBe(true);
  });

  it("is not gradable when the type isn't auto-graded or the item has no key", () => {
    const sa = { exerciseType: "SHORT_ANSWER", questions: [{ question: "Why?" }], expectedAnswers: [{ questionIndex: 0, answer: "x" }] };
    expect(checkOneAnswer(sa, 0, { answer: "x" })).toEqual({ gradable: false, correct: null, explanation: null });
    expect(checkOneAnswer({ ...mcq, expectedAnswers: [] }, 0, { selectedOption: 1 })).toEqual({ gradable: false, correct: null, explanation: null });
  });
});

describe("POST /api/v1/exercises/[id]/check", () => {
  const attempt = {
    id: "att-1",
    studentId: "stu-1",
    exerciseId: "ex-1",
    status: "IN_PROGRESS",
    exercise: {
      exerciseType: "MULTIPLE_CHOICE",
      questions: [{ question: "Which is 3/4?", options: ["A", "B", "C", "D"], correctOption: 2, explanation: "C is three quarter-steps from 0." }],
      expectedAnswers: [{ questionIndex: 0, correctOption: 2, explanation: "C is three quarter-steps from 0." }],
    },
  };
  const call = (body: unknown, id = "ex-1") =>
    checkItem(new Request(`http://localhost/api/v1/exercises/${id}/check`, { method: "POST", body: JSON.stringify(body) }) as never, {
      params: Promise.resolve({ id }),
    });

  beforeEach(() => {
    (auth as Mock).mockResolvedValue({ user: { id: "stu-1", role: "STUDENT", centerId: "c1" } });
    (prisma.exerciseAttempt.findUnique as Mock).mockResolvedValue(attempt);
  });

  it("returns only whether one item is right", async () => {
    const res = await call({ attemptId: "att-1", questionIndex: 0, answer: { selectedOption: 2 } });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      success: true,
      data: { questionIndex: 0, gradable: true, correct: true, explanation: "C is three quarter-steps from 0.", invalid: false, wrongTries: 0, hint: null, shown: null },
    });
  });

  it("negative: a wrong answer's response carries no answer key, no explanation and no questions", async () => {
    const res = await call({ attemptId: "att-1", questionIndex: 0, answer: { selectedOption: 0 } });
    const raw = await res.text();
    expect(JSON.parse(raw)).toEqual({
      success: true,
      data: { questionIndex: 0, gradable: true, correct: false, explanation: null, invalid: false, wrongTries: 1, hint: null, shown: null },
    });
    for (const leak of ["correctOption", "expectedAnswers", "\"answer\"", "explanation\":\"", "questions", "quarter-steps"]) {
      expect(raw).not.toContain(leak);
    }
  });

  it("R2-8: refuses a reveal before the tries run out, then shows the answer once and records it", async () => {
    (prisma.exerciseAttempt.updateMany as Mock).mockClear();
    // Second wrong try (four options: shown after the third).
    (prisma.exerciseAttempt.findUnique as Mock).mockResolvedValueOnce({ ...attempt, itemSupport: [{ questionIndex: 0, wrong: 1, shown: false }] });
    const early = await (await call({ attemptId: "att-1", questionIndex: 0, answer: { selectedOption: 1 } })).text();
    expect(JSON.parse(early).data).toMatchObject({ correct: false, wrongTries: 2, shown: null });
    expect(early).not.toContain("quarter-steps");

    // Third wrong try.
    (prisma.exerciseAttempt.findUnique as Mock).mockResolvedValueOnce({ ...attempt, itemSupport: [{ questionIndex: 0, wrong: 2, shown: false }] });
    const res = await call({ attemptId: "att-1", questionIndex: 0, answer: { selectedOption: 3 } });
    expect((await res.json()).data).toMatchObject({ correct: false, wrongTries: 3, shown: { answer: "C", explanation: "C is three quarter-steps from 0." } });
    const saved = (prisma.exerciseAttempt.updateMany as Mock).mock.calls.at(-1)?.[0].data.itemSupport;
    expect(saved).toEqual([{ questionIndex: 0, wrong: 3, shown: true }]);

    // A super admin previewing changes nothing on the student's record.
    (prisma.exerciseAttempt.updateMany as Mock).mockClear();
    (auth as Mock).mockResolvedValueOnce({ user: { id: "admin", role: "SUPER_ADMIN", centerId: null } });
    await call({ attemptId: "att-1", questionIndex: 0, answer: { selectedOption: 0 } });
    expect(prisma.exerciseAttempt.updateMany).not.toHaveBeenCalled();
  });

  it("R2-8: text in a number box is not a try", async () => {
    (prisma.exerciseAttempt.updateMany as Mock).mockClear();
    (prisma.exerciseAttempt.findUnique as Mock).mockResolvedValueOnce({
      ...attempt,
      exercise: { exerciseType: "NUMERICAL", questions: [{ question: "3 + 4 = ?" }], expectedAnswers: [{ questionIndex: 0, answer: 7 }] },
    });
    const res = await call({ attemptId: "att-1", questionIndex: 0, answer: { answer: "abc" } });
    expect((await res.json()).data).toMatchObject({ invalid: true, correct: null, wrongTries: 0, shown: null });
    expect(prisma.exerciseAttempt.updateMany).not.toHaveBeenCalled();
  });

  it("rejects signed-out callers, other students' attempts and finished attempts", async () => {
    (auth as Mock).mockResolvedValueOnce(null);
    expect((await call({ attemptId: "att-1", questionIndex: 0, answer: {} })).status).toBe(401);
    (auth as Mock).mockResolvedValueOnce({ user: { id: "stu-2", role: "STUDENT", centerId: "c1" } });
    expect((await call({ attemptId: "att-1", questionIndex: 0, answer: { selectedOption: 2 } })).status).toBe(403);
    (prisma.exerciseAttempt.findUnique as Mock).mockResolvedValueOnce({ ...attempt, status: "AUTO_GRADED" });
    expect((await call({ attemptId: "att-1", questionIndex: 0, answer: { selectedOption: 2 } })).status).toBe(409);
    (auth as Mock).mockResolvedValueOnce({ user: { id: "t-1", role: "TEACHER", centerId: "c1" } });
    expect((await call({ attemptId: "att-1", questionIndex: 0, answer: {} })).status).toBe(403);
  });

  it("validates the attempt, the exercise and the question index", async () => {
    expect((await call({ questionIndex: 0, answer: {} })).status).toBe(400);
    expect((await call({ attemptId: "att-1", questionIndex: 5, answer: { selectedOption: 1 } })).status).toBe(400);
    expect((await call({ attemptId: "att-1", questionIndex: -1, answer: { selectedOption: 1 } })).status).toBe(400);
    expect((await call({ attemptId: "att-1", questionIndex: 0, answer: { selectedOption: 1 } }, "ex-other")).status).toBe(400);
    (prisma.exerciseAttempt.findUnique as Mock).mockResolvedValueOnce(null);
    expect((await call({ attemptId: "att-x", questionIndex: 0, answer: {} })).status).toBe(404);
  });
});
