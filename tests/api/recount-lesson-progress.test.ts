// R2-1: the one-off recount runs the shared rule on every open placement and reports how many became ready.
import type { Mock } from "vitest";
import { recountLessonProgress } from "../../scripts/recountLessonProgress";
import { refreshLessonProgress } from "@/lib/academic/lesson-progress";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({ prisma: { studentAgeAssessment: { findMany: vi.fn() }, $disconnect: vi.fn() } }));
vi.mock("@/lib/academic/lesson-progress", () => ({ refreshLessonProgress: vi.fn() }));

it("recounts ACTIVE and PROMOTION_PENDING placements only, counting the newly ready", async () => {
  const p = (id: string) => ({ id, studentId: "s", centreId: "c", subject: "MATHEMATICS", readyForPromotion: false, currentAgeId: "a" });
  (prisma.studentAgeAssessment.findMany as Mock).mockResolvedValue([p("1"), p("2")]);
  (refreshLessonProgress as Mock).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  vi.spyOn(console, "log").mockImplementation(() => {});
  expect(await recountLessonProgress()).toEqual({ recounted: 2, ready: 1 });
  expect((prisma.studentAgeAssessment.findMany as Mock).mock.calls[0][0].where).toEqual({ status: { in: ["ACTIVE", "PROMOTION_PENDING"] } });
  expect(refreshLessonProgress).toHaveBeenCalledTimes(2);
});
