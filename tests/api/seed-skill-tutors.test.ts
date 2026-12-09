// The Skill Map demo intake: two subject tutors on the login screen, eleven students across Foundation to Year 10,
// groups of five or six, and sittings whose saved scores lead to the levels the seed gives.
import { demoAccounts } from "@/lib/demo-accounts";
import { startYear } from "@/lib/curriculum/check-results";
import { termOccurrences } from "@/prisma/seed-demo-term";
import { intakeSittings, SKILL_STUDENTS, SKILL_TIMETABLE, SKILL_TUTORS, slotStudents } from "@/prisma/seed-skill-tutors";

describe("login buttons", () => {
  it("offers Teacher Mathematics and Teacher English, pointing at the seeded tutors", () => {
    const list = demoAccounts({ NODE_ENV: "development" });
    expect(list.find((a) => a.label === "Teacher Mathematics")).toEqual({ label: "Teacher Mathematics", email: "teacher.maths@lms.com", password: "teacher123" });
    expect(list.find((a) => a.label === "Teacher English")).toEqual({ label: "Teacher English", email: "teacher.english@lms.com", password: "teacher123" });
    expect(SKILL_TUTORS.map((t) => t.email)).toEqual(["teacher.maths@lms.com", "teacher.english@lms.com"]);
    expect(new Set(list.map((a) => a.label)).size).toBe(list.length);
    expect(demoAccounts({ NODE_ENV: "production" })).toEqual([]);
  });
});

describe("students and groups", () => {
  it("has one student for every year from Foundation to Year 10, each with their own email and family name", () => {
    expect(SKILL_STUDENTS.map((s) => s.year)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(new Set(SKILL_STUDENTS.map((s) => s.email)).size).toBe(11);
    expect(new Set(SKILL_STUDENTS.map((s) => s.name.split(" ").pop())).size).toBe(11);
  });

  it("puts five or six students in every session, and every student in one Maths and one English group", () => {
    SKILL_TIMETABLE.forEach((_, i) => {
      expect(slotStudents(i).length).toBeGreaterThanOrEqual(5);
      expect(slotStudents(i).length).toBeLessThanOrEqual(6);
    });
    for (const s of SKILL_STUDENTS) {
      const slots = SKILL_TIMETABLE.filter((_, i) => slotStudents(i).some((x) => x.email === s.email));
      expect(slots.map((x) => x.tutor).sort()).toEqual([0, 1]);
    }
  });

  it("never books a tutor, a room or a student twice at once, on any day the seed runs", () => {
    for (let d = 0; d < 7; d++) {
      const occ = termOccurrences(SKILL_TIMETABLE, new Date(Date.UTC(2026, 11, 7 + d, 3, 0)), "Australia/Sydney", 2, 2);
      expect(occ.length).toBeGreaterThanOrEqual(16);
      for (const a of occ)
        for (const b of occ) {
          if (a === b || a.end <= b.start || b.end <= a.start) continue;
          expect(a.slot.tutor).not.toBe(b.slot.tutor);
          expect(a.slot.room).not.toBe(b.slot.room);
          const both = slotStudents(a.slotIndex).filter((s) => slotStudents(b.slotIndex).includes(s));
          expect(both).toEqual([]);
        }
    }
  });
});

describe("intake sittings", () => {
  it("lead to levels below, at and above the school year, and the last sitting always decides", () => {
    for (const s of SKILL_STUDENTS)
      for (const [subject, outcome] of [["MATHEMATICS", s.maths], ["ENGLISH", s.english]] as const) {
        const sittings = intakeSittings(subject, s.year, outcome);
        const last = sittings[sittings.length - 1];
        const placed = startYear(last);
        if (outcome === "below") {
          expect(last.recommendation, s.name).toBe("START_BELOW");
          expect(placed).toBe(Math.max(0, s.year - 1));
        } else if (outcome === "here") {
          expect(last.recommendation, s.name).toBe("START_HERE");
          expect(placed).toBe(s.year);
        } else {
          expect(sittings).toHaveLength(2);
          expect(sittings[0]).toMatchObject({ percent: 100, recommendation: "TRY_ABOVE", yearLevel: s.year });
          expect(last.recommendation, s.name).toBe("START_HERE");
          expect(placed).toBe(s.year + 1);
        }
        for (const g of sittings) expect(g.score).toBeLessThanOrEqual(g.total);
      }
  });

  it("spreads the levels: some students work below their year, some above, in each subject", () => {
    const level = (subject: "MATHEMATICS" | "ENGLISH") =>
      SKILL_STUDENTS.map((s) => startYear(intakeSittings(subject, s.year, subject === "MATHEMATICS" ? s.maths : s.english).at(-1)!) - s.year);
    for (const subject of ["MATHEMATICS", "ENGLISH"] as const) {
      expect(level(subject)).toContain(-1);
      expect(level(subject)).toContain(0);
      expect(level(subject)).toContain(1);
    }
  });

  it("edge: a Year 10 student who aces the paper stays at Year 10; a 'below' Foundation student stays at Foundation", () => {
    expect(intakeSittings("MATHEMATICS", 10, "above")).toHaveLength(1);
    expect(startYear(intakeSittings("ENGLISH", 0, "below")[0])).toBe(0);
  });
});
