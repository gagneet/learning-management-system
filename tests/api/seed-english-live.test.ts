// @featuretrace:demo-seed — A second live room: Teacher English (Daniel Wright) with three of his youngest students.
// Layer: test
// Data flow: tests → ENGLISH_LIVE · seedLiveSession(options) with a fake db (global)
import type { Mock } from "vitest";
import { ENGLISH_LIVE, seedLiveSession, LIVE_ROOM } from "@/prisma/seed-demo-extras";
import { SKILL_STUDENTS, SKILL_TIMETABLE, SKILL_TUTORS, slotStudents } from "@/prisma/seed-skill-tutors";

const NOW = new Date("2026-12-09T05:00:00Z");
const fakeDb = () => {
  const db = {
    session: { create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: "s1", ...data })), updateMany: vi.fn(async () => ({ count: 0 })) },
    studentSessionEnrollment: { createMany: vi.fn(async () => ({ count: 0 })) },
  };
  return db;
};
const ctx = { centreId: "c1", parentId: "p", teacherId: "t-main", classId: "k", password: "x", ageLevelMap: {}, now: NOW };

describe("Teacher English live room", () => {
  it("positive: three of Daniel Wright's Foundation–Year 5 students, in his own room, live now", () => {
    expect(ENGLISH_LIVE.tutorEmail).toBe(SKILL_TUTORS[1].email);
    expect(ENGLISH_LIVE.studentEmails).toHaveLength(3);
    const juniors = slotStudents(SKILL_TIMETABLE.findIndex((s) => s.tutor === 1 && s.title.includes("Foundation"))).map((s) => s.email);
    for (const e of ENGLISH_LIVE.studentEmails) expect(juniors).toContain(e);
    expect(ENGLISH_LIVE.room).toBe("Room 6");
    expect(ENGLISH_LIVE.room).not.toBe(LIVE_ROOM.room);
    expect(ENGLISH_LIVE.minutesAgo).toBeLessThan(ENGLISH_LIVE.minutes);
    expect(SKILL_STUDENTS.filter((s) => (ENGLISH_LIVE.studentEmails as readonly string[]).includes(s.email))).toHaveLength(3);
  });

  it("positive: seedLiveSession books the given tutor, room and title; the default room is unchanged", async () => {
    const db = fakeDb();
    const s = await seedLiveSession(db as never, ctx, ["a", "b", "c"], { ...ENGLISH_LIVE, tutorId: "t-eng" });
    expect(s).toMatchObject({ tutorId: "t-eng", physicalLocation: "Room 6", title: ENGLISH_LIVE.title, status: "LIVE", duration: ENGLISH_LIVE.minutes });
    expect((s.startTime as Date).getTime()).toBe(NOW.getTime() - ENGLISH_LIVE.minutesAgo * 60_000);
    // Step-aside covers this tutor and this room, so nothing of Daniel's or Room 6 clashes with it.
    const where = (db.session.updateMany as Mock).mock.calls[0][0].where;
    expect(where.OR).toEqual(expect.arrayContaining([{ tutorId: "t-eng" }, { physicalLocation: "Room 6" }]));

    const main = await seedLiveSession(fakeDb() as never, ctx, ["a"]);
    expect(main).toMatchObject({ tutorId: "t-main", physicalLocation: "Room 2", title: LIVE_ROOM.title, duration: 90 });
  });
});
