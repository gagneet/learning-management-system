// R2-1: one rule for "ready for the level test": every lesson the level has, each at or above the pass mark.
import { curriculumGap, isMastered, lessonVerdict, levelProgress, masteredLessonNumbers, nextStepText } from "@/lib/academic/promotion-readiness";

const marked = (pct: number | null) => ({ status: "MARKED", percentageScore: pct, score: pct, maxScore: 100 });

describe("isMastered: a lesson counts only at or above the pass mark", () => {
  it("below the pass mark is not mastered (needs another go)", () => {
    expect(isMastered(marked(57), 80)).toBe(false);
    expect(isMastered(marked(79.9), 80)).toBe(false);
  });
  it("at or above the pass mark is mastered", () => {
    expect(isMastered(marked(80), 80)).toBe(true);
    expect(isMastered(marked(100), 80)).toBe(true);
  });
  it("uses score / maxScore when no percentage was stored", () => {
    expect(isMastered({ status: "MARKED", percentageScore: null, score: 9, maxScore: 10 }, 80)).toBe(true);
    expect(isMastered({ status: "MARKED", percentageScore: null, score: 6, maxScore: 10 }, 80)).toBe(false);
  });
  it("a mark out of 0 has no usable score: the marker's verdict stands (review on #126)", () => {
    expect(isMastered({ status: "MARKED", percentageScore: null, score: 0, maxScore: 0 }, 80)).toBe(true);
  });
  it("a tutor's Advance (COMPLETED, no score) is mastered: the tutor applied the pass mark in the wrap-up", () => {
    expect(isMastered({ status: "COMPLETED", percentageScore: null, score: null, maxScore: 100 }, 80)).toBe(true);
  });
  it("work not yet marked, or sent back, is never mastered", () => {
    for (const status of ["SUBMITTED", "IN_PROGRESS", "NEEDS_REVISION", "NOT_STARTED"]) {
      expect(isMastered({ status, percentageScore: 100, score: 100, maxScore: 100 }, 80)).toBe(false);
    }
  });
});

describe("masteredLessonNumbers: distinct steps of the level, counted once", () => {
  it("a platform lesson and the centre lesson that replaced it are one step", () => {
    const rows = [
      { lessonNumber: 1, ...marked(90) },
      { lessonNumber: 1, ...marked(85) },
      { lessonNumber: 2, ...marked(50) },
    ];
    expect(masteredLessonNumbers(rows, 80, new Set([1, 2, 3]))).toEqual(new Set([1]));
  });
  it("a lesson no longer in the level does not count", () => {
    expect(masteredLessonNumbers([{ lessonNumber: 7, ...marked(90) }], 80, new Set([1, 2]))).toEqual(new Set());
  });
});

describe("levelProgress", () => {
  it("5 of 6 is not ready; 6 of 6 is", () => {
    expect(levelProgress(5, 6)).toEqual({ mastered: 5, required: 6, left: 1, ready: false });
    expect(levelProgress(6, 6)).toEqual({ mastered: 6, required: 6, left: 0, ready: true });
  });
  it("a level with no lessons is never '0 of 0, ready'", () => {
    expect(levelProgress(0, 0).ready).toBe(false);
  });
  it("a placement already flagged stays ready when a lesson is added to the level later", () => {
    expect(levelProgress(6, 7, true)).toEqual({ mastered: 6, required: 7, left: 0, ready: true });
  });
  it("never shows more mastered than the level has", () => {
    expect(levelProgress(9, 6).mastered).toBe(6);
  });
});

describe("nextStepText", () => {
  it("counts down to the level test", () => {
    expect(nextStepText(levelProgress(4, 6))).toBe("2 lessons to the next level test");
    expect(nextStepText(levelProgress(5, 6))).toBe("1 lesson to the next level test");
    expect(nextStepText(levelProgress(6, 6))).toBe("Ready for the next level test");
  });
  it("a level with no lessons says so instead of promising a test", () => {
    expect(nextStepText(levelProgress(0, 0))).toBe("No lessons at this level yet");
  });
});

describe("lessonVerdict: the same words for student, parent and tutor", () => {
  it("below the pass mark, or sent back, needs another go", () => {
    expect(lessonVerdict(marked(57), 80)).toBe("again");
    expect(lessonVerdict({ status: "NEEDS_REVISION", percentageScore: null, score: null, maxScore: 100 }, 80)).toBe("again");
  });
  it("at the pass mark is mastered; handed in is waiting; not handed in is nothing", () => {
    expect(lessonVerdict(marked(80), 80)).toBe("mastered");
    expect(lessonVerdict({ status: "SUBMITTED", percentageScore: null, score: null, maxScore: 100 }, 80)).toBe("waiting");
    expect(lessonVerdict({ status: "IN_PROGRESS", percentageScore: null, score: null, maxScore: 100 }, 80)).toBeNull();
  });
});

describe("curriculumGap: a level+subject that cannot be completed is flagged", () => {
  it("no lessons, or no promotion test; otherwise nothing", () => {
    expect(curriculumGap(0, true)).toBe("No lessons");
    expect(curriculumGap(6, false)).toBe("No test for this level");
    expect(curriculumGap(6, true)).toBeNull();
  });
});
