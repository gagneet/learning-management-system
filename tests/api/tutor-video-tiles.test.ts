// @featuretrace:tutor-video-tiles — Compact console tiles beside the video grid: need state, current item, wait, location, order.
// Layer: test
// Data flow: tests → lib/tutoring/video-tiles.ts (global)
// Related: lib/tutoring/video-tiles.ts
//          lib/tutoring/console.ts
import { compactTiles } from "@/lib/tutoring/video-tiles";

const start = new Date("2026-12-02T05:00:00Z");
const now = new Date("2026-12-02T05:20:00Z");
const item = (over: Partial<{ order: number; kind: "COMPUTER" | "TUTOR_LED" | "WRITTEN"; status: "TODO" | "IN_PROGRESS" | "DONE" | "SKIPPED"; startedAt: Date | null }>) => ({
  order: 1, kind: "COMPUTER" as const, title: "Fractions: computer practice", status: "TODO" as const, startMinute: 0, plannedMinutes: 20, startedAt: null, ...over,
});

describe("compactTiles", () => {
  const enrolments = [
    { id: "e1", student: { id: "s1", name: "Ava" }, lastActiveAt: now, planItems: [item({ status: "IN_PROGRESS", startedAt: new Date("2026-12-02T05:10:00Z") })], help: null },
    { id: "e2", student: { id: "s2", name: "Ben" }, lastActiveAt: null, planItems: [item({})], help: { priority: "HIGH", createdAt: new Date("2026-12-02T05:15:00Z") } },
    { id: "e3", student: { id: "s3", name: "Cy" }, lastActiveAt: null, planItems: [item({ status: "DONE" })], help: null },
  ];
  const tiles = compactTiles(enrolments, { sessionStart: start, mode: "HYBRID", inVideoCall: new Set(["s2"]) }, now);

  it("puts whoever needs the tutor first, with the state's word and their wait", () => {
    expect(tiles.map((t) => t.studentName)).toEqual(["Ben", "Ava", "Cy"]);
    expect(tiles[0]).toMatchObject({ state: "help", reason: "Asked for help", waitMinutes: 5, location: "online" });
  });
  it("shows the current item and plan progress; a finished plan has no current item", () => {
    expect(tiles[1]).toMatchObject({ state: "on_track", current: { kind: "COMPUTER", title: "Fractions: computer practice" }, planDone: 0, planTotal: 1, location: "unknown" });
    expect(tiles[2]).toMatchObject({ state: "done", current: null, planDone: 1 });
  });
});
