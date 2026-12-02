// @featuretrace:tutor-marking — Pure queue logic for the tutor's marking page: filters, oldest first, auto scores, optional rubric.
// Layer: test
// Related: lib/marking/tutor-queue.ts
import { autoScoreOf, kindCounts, parseMarkFilter, rubricToScore, sortTutorQueue, suggestedScore } from "@/lib/marking/tutor-queue";

const row = (kind: "lesson" | "paper" | "homework", submittedAt: string | null) => ({ kind, id: `${kind}-${submittedAt}`, submittedAt });

describe("tutor marking queue", () => {
  it("parses the type filter from the URL; junk is All", () => {
    expect(parseMarkFilter("lesson")).toBe("lesson");
    expect(parseMarkFilter("homework")).toBe("homework");
    expect(parseMarkFilter("password")).toBeNull();
    expect(parseMarkFilter(undefined)).toBeNull();
    expect(parseMarkFilter(["paper", "lesson"])).toBe("paper");
  });

  it("sorts longest wait first; unknown hand-in times go last", () => {
    const out = sortTutorQueue([row("paper", "2026-11-03T00:00:00Z"), row("homework", null), row("lesson", "2026-11-01T00:00:00Z")]);
    expect(out.map((r) => r.kind)).toEqual(["lesson", "paper", "homework"]);
  });

  it("counts each kind and the total", () => {
    expect(kindCounts([row("paper", null), row("paper", null), row("lesson", null)])).toEqual({ all: 3, lesson: 1, paper: 2, homework: 0 });
  });

  it("adds up auto-scored attempts and ignores unscored ones", () => {
    expect(autoScoreOf([{ score: 3, maxScore: 5 }, { score: null, maxScore: 4 }, { score: 4, maxScore: 5 }])).toEqual({ score: 7, max: 10 });
    expect(autoScoreOf([{ score: null, maxScore: 4 }])).toBeNull();
    expect(autoScoreOf([])).toBeNull();
  });

  it("turns a complete rubric into a score out of the item's total (nearest half)", () => {
    expect(rubricToScore([4, 4, 4, 4], 100)).toBe(100);
    expect(rubricToScore([3, 2, 4, 1], 100)).toBe(62.5);
    expect(rubricToScore([3, 3, 3, 2], 10)).toBe(7);
    expect(rubricToScore([3, null, 3, 2], 10)).toBeNull();
    expect(rubricToScore([], 10)).toBeNull();
  });

  it("suggests a starting score from the auto mark: a percentage for lessons, scaled for homework", () => {
    expect(suggestedScore({ score: 7, max: 10 }, 100)).toBe(70);
    expect(suggestedScore({ score: 7, max: 10 }, 20)).toBe(14);
    expect(suggestedScore({ score: 1, max: 3 }, 100)).toBe(33.5);
    expect(suggestedScore(null, 100)).toBeNull();
    expect(suggestedScore({ score: 0, max: 0 }, 100)).toBeNull();
  });
});
