// @featuretrace:charts — Scale maths behind the plain SVG/flex charts (no chart library).
// Layer: test
// Related: components/charts/scale.ts
import {
  axisTicks, diverging, gapBucket, gapTone, linePath, linear, niceMax, pct, seatTicks, stackPercents } from "@/components/charts/scale";

describe("niceMax", () => {
  it("rounds a maximum up to a readable axis top", () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(7)).toBe(8);
    expect(niceMax(13)).toBe(16);
    expect(niceMax(42)).toBe(50);
    expect(niceMax(118)).toBe(120);
    expect(niceMax(0.7)).toBe(0.8);
  });
});

describe("linear", () => {
  it("maps a domain onto a range, both directions", () => {
    const y = linear([0, 10], [200, 0]);
    expect(y(0)).toBe(200);
    expect(y(5)).toBe(100);
    expect(y(10)).toBe(0);
  });
  it("a flat domain maps to the start of the range (no divide by zero)", () => {
    expect(linear([3, 3], [0, 100])(3)).toBe(0);
  });
});

describe("pct", () => {
  it("clamps to 0–100", () => {
    expect(pct(5, 10)).toBe(50);
    expect(pct(15, 10)).toBe(100);
    expect(pct(-1, 10)).toBe(0);
    expect(pct(1, 0)).toBe(0);
  });
});

describe("diverging", () => {
  it("draws from the centre line, clamped to ±limit", () => {
    expect(diverging(-1.5, 2)).toEqual({ left: 12.5, width: 37.5 });
    expect(diverging(1, 2)).toEqual({ left: 50, width: 25 });
    expect(diverging(5, 2)).toEqual({ left: 50, width: 50 });
    expect(diverging(-9, 2)).toEqual({ left: 0, width: 50 });
    expect(diverging(0, 2)).toEqual({ left: 50, width: 0 });
    // A zero or bad limit draws nothing rather than NaN% (review).
    expect(diverging(1, 0)).toEqual({ left: 50, width: 0 });
    expect(diverging(1, Number.NaN)).toEqual({ left: 50, width: 0 });
  });
});

describe("gap colours", () => {
  it("level vs age: red at ≤ −1, orange below 0, green at 0 or more", () => {
    expect(gapTone(-1.2)).toBe("#C2362B");
    expect(gapTone(-1)).toBe("#C2362B");
    expect(gapTone(-0.4)).toBe("#C0601A");
    expect(gapTone(0)).toBe("#2E7D4F");
    expect(gapTone(1.3)).toBe("#2E7D4F");
  });
  it("progress buckets: behind 2+, behind 1–2, within 1, ahead", () => {
    expect(gapBucket(-2.5)).toBe("behind2");
    expect(gapBucket(-2)).toBe("behind2");
    expect(gapBucket(-1.5)).toBe("behind1");
    expect(gapBucket(-0.5)).toBe("within");
    expect(gapBucket(0.9)).toBe("within");
    expect(gapBucket(1)).toBe("ahead");
  });
});

describe("stackPercents", () => {
  it("whole percentages that always add up to 100 (largest remainder)", () => {
    const p = stackPercents([1, 1, 1]);
    expect(p.reduce((a, b) => a + b, 0)).toBe(100);
    expect(p).toEqual([34, 33, 33]);
    expect(stackPercents([5, 0, 15])).toEqual([25, 0, 75]);
  });
  it("all zeros → all zeros", () => {
    expect(stackPercents([0, 0])).toEqual([0, 0]);
  });
});

describe("seatTicks", () => {
  it("one tick per student; ticks past the recommended 6 are over", () => {
    expect(seatTicks(4)).toEqual(["ok", "ok", "ok", "ok"]);
    expect(seatTicks(8).filter((t) => t === "over")).toHaveLength(2);
    expect(seatTicks(8, 7).filter((t) => t === "over")).toHaveLength(1);
  });
});

describe("linePath", () => {
  it("joins points with M/L, skipping gaps (null)", () => {
    expect(linePath([[0, 10], [5, 20], [10, 15]])).toBe("M0 10L5 20L10 15");
    expect(linePath([[0, 10], null, [10, 15], [20, 5]])).toBe("M0 10M10 15L20 5");
    expect(linePath([])).toBe("");
  });
});

describe("axisTicks (R2-2)", () => {
  it("positive: counts get whole, evenly spaced ticks from 0", () => {
    expect(axisTicks(19, 4, true)).toEqual({ top: 20, ticks: [0, 5, 10, 15, 20] });
    expect(axisTicks(1, 4, true)).toEqual({ top: 1, ticks: [0, 1] });
    expect(axisTicks(6, 4, true)).toEqual({ top: 6, ticks: [0, 2, 4, 6] });
    expect(axisTicks(5, 4, true)).toEqual({ top: 6, ticks: [0, 2, 4, 6] });
  });
  it("edge: all zero → a 0–1 axis; fractions keep quarter steps; large values stay whole", () => {
    expect(axisTicks(0, 4, true)).toEqual({ top: 1, ticks: [0, 1] });
    expect(axisTicks(0.7, 4, false)).toEqual({ top: 0.8, ticks: [0, 0.2, 0.4, 0.6, 0.8] });
    expect(axisTicks(1234, 4, true).ticks).toEqual([0, 400, 800, 1200, 1600]);
  });
});
