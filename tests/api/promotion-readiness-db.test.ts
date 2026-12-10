// R2-1: lessons per level and levels without a test, per centre and subject.
import type { Mock } from "vitest";
import { levelKey, levelsWithoutTest, withLessonsRequired } from "@/lib/academic/promotion-readiness-db";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({ prisma: { ageAssessmentLesson: { findMany: vi.fn() }, agePromotionTest: { findMany: vi.fn() } } }));

const maths = { centreId: "c1", currentAgeId: "age9", subject: "MATHEMATICS" as const };
const english = { ...maths, subject: "ENGLISH" as const };

beforeEach(() => vi.clearAllMocks());

it("a test for one subject does not cover another subject at the same level (review on #126)", async () => {
  (prisma.agePromotionTest.findMany as Mock).mockResolvedValue([{ assessmentAgeId: "age9", subject: "MATHEMATICS" }]);
  const missing = await levelsWithoutTest([maths, english]);
  expect([...missing]).toEqual([levelKey(english)]);
  const where = (prisma.agePromotionTest.findMany as Mock).mock.calls[0][0].where;
  expect(where.isActive).toBe(true);
  expect(where.AND[0]).toEqual({ OR: [{ centreId: null }, { centreId: "c1" }] });
});

it("counts each level's lessons once, a centre lesson replacing the platform one; no lessons → 0", async () => {
  const l = (n: number, centreId: string | null = null) => ({ assessmentAgeId: "age9", subject: "MATHEMATICS", lessonNumber: n, centreId });
  (prisma.ageAssessmentLesson.findMany as Mock).mockResolvedValue([l(1), l(2), l(2, "c1"), l(3)]);
  const [m, e] = await withLessonsRequired([maths, english]);
  expect(m.lessonsRequired).toBe(3);
  expect(e.lessonsRequired).toBe(0);
});

it("LP-5: a lesson a centre writes adds one to that centre's lesson count; another centre is not affected", async () => {
  const l = (n: number, centreId: string | null = null) => ({ assessmentAgeId: "age9", subject: "MATHEMATICS", lessonNumber: n, centreId });
  (prisma.ageAssessmentLesson.findMany as Mock).mockImplementation(({ where }: { where: { AND: [{ OR: { centreId: string | null }[] }] } }) =>
    Promise.resolve(where.AND[0].OR.some((o) => o.centreId === "c1") ? [l(1), l(2), l(3), l(4, "c1")] : [l(1), l(2), l(3)]),
  );
  const [mine, other] = await withLessonsRequired([maths, { ...maths, centreId: "c2" }]);
  expect(mine.lessonsRequired).toBe(4);
  expect(other.lessonsRequired).toBe(3);
});
