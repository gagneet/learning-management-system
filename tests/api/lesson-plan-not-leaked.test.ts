// @featuretrace:lesson-plans — 2.8.1 (audit C-H1): the lesson and level GETs never return a lesson plan (answers, support note).
// Layer: test
// Data flow: GET /api/v1/lessons/[id], /assessment-levels/[id], /assessment-levels/[id]/lessons → withoutPlan (global)
import type { Mock } from "vitest";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { GET as getLesson } from "@/app/api/v1/lessons/[lessonId]/route";
import { GET as getLevel } from "@/app/api/v1/assessment-levels/[id]/route";
import { GET as getLevelLessons } from "@/app/api/v1/assessment-levels/[id]/lessons/route";
import { withoutPlan } from "@/lib/curriculum/lesson-plan";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    ageAssessmentLesson: { findUnique: vi.fn(), findMany: vi.fn() },
    assessmentAge: { findUnique: vi.fn() },
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));

const PLAN = { objective: "Add", practice: [{ prompt: "2+2", answer: "4" }], support: "Secret tutor note" };
const row = (over: Record<string, unknown> = {}) => ({
  id: "l1", assessmentAgeId: "a1", centreId: null, subject: "MATHEMATICS", lessonNumber: 1, isActive: true, title: "Adding",
  contentData: { lessonPlan: PLAN, videoUrl: "https://example.test/v.mp4" }, ...over,
});
const as = (role: string) => (auth as Mock).mockResolvedValue({ user: { id: "u1", role, centerId: "c1" } });
const leaks = (body: unknown) => JSON.stringify(body).includes("lessonPlan") || JSON.stringify(body).includes("Secret tutor note");
const ctx = (id: string) => ({ params: Promise.resolve({ id, lessonId: id }) });

beforeEach(() => {
  vi.clearAllMocks();
  (prisma.ageAssessmentLesson.findUnique as Mock).mockResolvedValue(row());
  (prisma.ageAssessmentLesson.findMany as Mock).mockResolvedValue([row(), row({ id: "l2", lessonNumber: 2 })]);
  (prisma.assessmentAge.findUnique as Mock).mockResolvedValue({ id: "a1", lessons: [row()], promotionTests: [] });
});

describe("negative: no role gets the plan from these GETs", () => {
  for (const role of ["STUDENT", "PARENT", "FINANCE_ADMIN", "TEACHER"]) {
    it(`${role}: /lessons/[id], /assessment-levels/[id] and its /lessons carry no plan`, async () => {
      as(role);
      const r1 = await getLesson(new Request("http://x/api/v1/lessons/l1") as never, ctx("l1") as never);
      const r2 = await getLevel(new Request("http://x/api/v1/assessment-levels/a1") as never, ctx("a1") as never);
      const r3 = await getLevelLessons(new Request("http://x/api/v1/assessment-levels/a1/lessons") as never, ctx("a1") as never);
      for (const r of [r1, r2, r3]) {
        expect(r.status).toBe(200);
        expect(leaks(await r.json())).toBe(false);
      }
    });
  }
});

describe("positive: the rest of the lesson is still there", () => {
  it("keeps the title and the other contentData keys", async () => {
    as("STUDENT");
    const body = await (await getLesson(new Request("http://x/api/v1/lessons/l1") as never, ctx("l1") as never)).json();
    expect(body.data.title).toBe("Adding");
    expect(body.data.contentData).toEqual({ videoUrl: "https://example.test/v.mp4" });
  });
});

describe("edge", () => {
  it("withoutPlan leaves null or non-object contentData alone and never mutates the row", () => {
    expect(withoutPlan({ id: "x", contentData: null })).toEqual({ id: "x", contentData: null });
    expect(withoutPlan({ id: "x", contentData: [1] })).toEqual({ id: "x", contentData: [1] });
    const r = row();
    withoutPlan(r);
    expect((r.contentData as { lessonPlan?: unknown }).lessonPlan).toBe(PLAN);
  });
});
