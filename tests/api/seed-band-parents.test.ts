// R2-13 item 3 on a re-seed: the band students' old parent link (Parent 2) is cleared, so seedParents gives them their own.
import { seedAgeStudents } from "../../prisma/seed-demo-extras";

describe("seedAgeStudents on an existing database", () => {
  it("clears the parent link on update, not only on create", async () => {
    const upserts: { update: Record<string, unknown> }[] = [];
    const any = () => vi.fn(async () => ({ id: "x" }));
    const db = {
      user: { upsert: vi.fn(async (a: { update: Record<string, unknown> }) => (upserts.push(a), { id: `u${upserts.length}` })) },
      gamificationProfile: { upsert: any() },
      studentAgeAssessment: { create: any() },
      ageLessonCompletion: { createMany: any(), create: any() },
      classMembership: { createMany: any() },
    };
    const ctx = { centreId: "c1", password: "h", now: new Date("2026-12-09T00:00:00Z"), ageLevelMap: {}, teacherId: "t1" };
    await seedAgeStudents(db as never, ctx as never).catch(() => undefined);
    expect(upserts.length).toBeGreaterThan(0);
    for (const u of upserts) expect(u.update).toHaveProperty("parentId", null);
  });
});
