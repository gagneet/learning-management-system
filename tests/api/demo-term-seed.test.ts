// @featuretrace:demo-seed — The demo term: a weekly after-school timetable in the centre's zone, past weeks completed, the next ones scheduled.
// Layer: test
// Related: prisma/seed-demo-term.ts
import { attendanceFor, rosters, termOccurrences, TIMETABLE } from "../../prisma/seed-demo-term";
import { zonedParts } from "@/lib/academic/timezone";

const TZ = "Australia/Sydney";
// Thursday 3 Dec 2026, 09:00 in Sydney.
const NOW = new Date("2026-12-02T22:00:00Z");

describe("demo term timetable", () => {
  const occ = termOccurrences(TIMETABLE, NOW, TZ, 8, 2);

  it("puts every class at its after-school wall-clock time in the centre's zone", () => {
    for (const o of occ) {
      const p = zonedParts(o.start, TZ);
      expect(p.hour * 60 + p.minute).toBe(o.slot.hour * 60 + o.slot.minute);
      const weekday = new Date(Date.UTC(p.year, p.month, p.day)).getUTCDay();
      expect(weekday).toBe(o.slot.weekday);
    }
  });

  it("completes the past, schedules the future and skips nothing in between", () => {
    const past = occ.filter((o) => o.status === "COMPLETED");
    const future = occ.filter((o) => o.status === "SCHEDULED");
    expect(past.every((o) => o.end <= NOW)).toBe(true);
    expect(future.every((o) => o.start > NOW)).toBe(true);
    // 8 past weeks + this week's earlier days, 2 weeks ahead + this week's later days
    expect(past.length).toBeGreaterThanOrEqual(8 * TIMETABLE.length);
    expect(future.length).toBeGreaterThanOrEqual(2 * TIMETABLE.length);
  });

  it("books every student into two classes, keeping groups small", () => {
    const ids = Array.from({ length: 17 }, (_, i) => `s${i}`);
    const r = rosters([ids.slice(0, 9), ids.slice(9)]);
    const counts = new Map<string, number>();
    r.flat().forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
    expect([...counts.values()].every((n) => n === 2)).toBe(true);
    expect(counts.size).toBe(17);
    expect(r.every((g) => g.length >= 3 && g.length <= 8)).toBe(true);
  });

  it("skips a tutor with no classes in a custom timetable instead of crashing", () => {
    const onlyTutor0 = TIMETABLE.filter((t) => t.tutor === 0);
    const r = rosters([["a", "b"], ["c"]], onlyTutor0);
    expect(r.flat().sort()).toEqual(["a", "a", "b", "b"]);
  });

  it("marks mostly present, deterministically, with more absences for a struggling student", () => {
    const all = Array.from({ length: 400 }, (_, i) => attendanceFor(i, false));
    expect(attendanceFor(7, false)).toBe(attendanceFor(7, false));
    const present = all.filter((s) => s === "PRESENT" || s === "LATE").length / all.length;
    expect(present).toBeGreaterThan(0.8);
    const absentStruggling = Array.from({ length: 400 }, (_, i) => attendanceFor(i, true)).filter((s) => s === "ABSENT").length;
    const absentOthers = all.filter((s) => s === "ABSENT").length;
    expect(absentStruggling).toBeGreaterThan(absentOthers);
  });
});
