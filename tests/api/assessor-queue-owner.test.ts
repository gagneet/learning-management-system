// @featuretrace:assessor-queue — R2-11: one owner filter in loadQueue, so the turnaround tile and the queue page agree.
// Layer: test
// Data flow: mocked prisma rows (two centres) → loadQueue(centreId, role) → GET /api/v1/marking-queue + My turnaround page (centre-scoped)
// Related: lib/marking/load.ts
//          app/api/v1/marking-queue/route.ts
//          app/dashboard/assessor/turnaround/page.tsx
//          app/dashboard/assessor/AssessorQueue.tsx
import type { Mock } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { auth as authFn } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loadQueue, saveMark } from "@/lib/marking/load";
import { GET } from "@/app/api/v1/marking-queue/route";
import TurnaroundPage from "@/app/dashboard/assessor/turnaround/page";
import AssessorQueue from "@/app/dashboard/assessor/AssessorQueue";

vi.mock("next/navigation", () => ({ redirect: vi.fn(), useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }), usePathname: () => "/" }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/marking/tutor-load", () => ({ lessonWork: vi.fn(async () => new Map()), ATTEMPT_SELECT: {}, toWork: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const rows = (key: string) => vi.fn(async ({ where }: { where: { centreId: string } }) =>
    (globalThis as unknown as { __rows: Record<string, { centreId: string }[]> }).__rows[key].filter((r) => r.centreId === where.centreId));
  return {
    prisma: {
      paperWork: { findMany: rows("paper"), findFirst: vi.fn(), update: vi.fn() },
      homeworkAssignment: { findMany: rows("homework"), update: vi.fn() },
      ageLessonCompletion: { findMany: rows("lesson"), update: vi.fn() },
      agePromotionAttempt: { findMany: rows("test"), update: vi.fn() },
      user: { count: vi.fn(async () => 1) },
      workMark: { findMany: vi.fn(async () => []), count: vi.fn(async () => 0), findUnique: vi.fn(async () => null), create: vi.fn(async () => ({ id: "m1" })), updateMany: vi.fn() },
    },
  };
});

const HOUR = 3_600_000;
const ago = (h: number) => new Date(Date.now() - h * HOUR);
const student = { name: "Sam" };
const session = { title: "Tue 4 pm English", tutor: { name: "Tara" } };
const placement = { currentAge: { displayLabel: "Year 4" }, placedBy: { name: "Tara" } };
const paper = (id: string, centreId: string, h: number) => ({
  id, centreId, createdAt: ago(h), mimeType: "image/png", studentId: "s1", student, exercise: { title: "Persuasive paragraph" }, planItem: null, enrollment: { session },
});
const db = prisma as unknown as { user: { count: Mock }; workMark: Record<string, Mock>; paperWork: Record<string, Mock> };

beforeEach(() => {
  vi.clearAllMocks();
  db.user.count.mockResolvedValue(1);
  (globalThis as unknown as { __rows: unknown }).__rows = {
    // Centre c1: two papers (one past the 48 h SLA) and a test for the assessor; an online lesson and homework for the tutor.
    paper: [paper("p1", "c1", 60), paper("p2", "c1", 5), paper("pX", "c2", 70)],
    homework: [{
      id: "h1", centreId: "c1", submittedAt: ago(80), updatedAt: ago(80), studentId: "s1", totalScore: 8, totalMaxScore: 10, dueDate: null,
      student, exercise: { title: "Fractions" }, assignedBy: { name: "Tara" }, attempts: [],
    }],
    lesson: [{
      id: "l1", centreId: "c1", completedAt: ago(50), updatedAt: ago(50), studentId: "s1", lessonId: "al1", score: 7, maxScore: 10,
      student, lesson: { title: "Main idea", subject: "ENGLISH", lessonNumber: 2, strandArea: null }, placement,
    }],
    test: [{ id: "t1", centreId: "c1", submittedAt: ago(20), studentId: "s1", score: null, student, promotionTest: { title: "Year 4", subject: "ENGLISH", totalMarks: 20 }, placement }],
  };
});

describe("loadQueue owns the WF-11 filter (R2-11)", () => {
  it("positive: an assessor gets paper and tests only; a leader gets every item", async () => {
    expect((await loadQueue("c1", "ASSESSOR")).map((i) => i.id)).toEqual(["p1", "t1", "p2"]);
    expect((await loadQueue("c1", "CENTER_ADMIN")).map((i) => i.id)).toEqual(["h1", "p1", "l1", "t1", "p2"]);
  });
  it("negative: an assessor never sees another centre's item", async () => {
    expect((await loadQueue("c1", "ASSESSOR")).some((i) => i.id === "pX")).toBe(false);
    expect((await loadQueue("c2", "ASSESSOR")).map((i) => i.id)).toEqual(["pX"]);
  });
  it("edge: no assessor in the centre → everything is the tutor's and the assessor view is empty", async () => {
    db.user.count.mockResolvedValue(0);
    expect(await loadQueue("c1", "ASSESSOR")).toEqual([]);
    expect((await loadQueue("c1", "TEACHER")).length).toBe(5);
  });
  it("edge: a lesson flagged for moderation (draft) moves to the assessor", async () => {
    db.workMark.findMany.mockResolvedValueOnce([{ kind: "LESSON", itemId: "l1", rubric: [], feedback: null, moderation: true, markerId: "u2", marker: { name: "Tara", role: "TEACHER" } }]);
    expect((await loadQueue("c1", "ASSESSOR")).map((i) => i.id)).toContain("l1");
  });
});

describe("the turnaround tile and the queue count the same items", () => {
  const auth = authFn as unknown as Mock;
  it("positive: tile 'N in the queue' = GET /api/v1/marking-queue waiting, and past-SLA matches", async () => {
    auth.mockResolvedValue({ user: { id: "a1", role: "ASSESSOR", centerId: "c1" } });
    const body = await (await GET(new NextRequest("http://x/api/v1/marking-queue"))).json();
    expect(body.kpis).toMatchObject({ waiting: 3, pastSla: 1 });
    const html = renderToStaticMarkup(await TurnaroundPage());
    expect(html).toContain("3 in the queue");
    expect(html).toMatch(/Waiting past SLA now[\s\S]*?>1</);
  });
});

describe("a draft mark stays with the marker", () => {
  it("negative: saving a draft writes nothing to the paper record that students and parents read", async () => {
    db.paperWork.findFirst.mockResolvedValueOnce({ studentId: "s1", createdAt: ago(5), markedAt: null });
    const r = await saveMark({
      centreId: "c1", markerId: "a1", markerRole: "ASSESSOR", kind: "PAPER", itemId: "p2", scores: [3, null, null, null],
      total: 0, max: 0, feedback: "", moderation: false, release: false,
    });
    expect(r, JSON.stringify(r)).toMatchObject({ ok: true, released: false });
    expect(db.workMark.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "DRAFT" }) }));
    expect(db.paperWork.update).not.toHaveBeenCalled();
  });
});

describe("empty queue", () => {
  it("edge: renders 'Nothing waiting', not a blank pane", () => {
    const html = renderToStaticMarkup(createElement(AssessorQueue, {
      rows: [], counts: { All: 0, Paper: 0, Online: 0, Test: 0 }, kpis: { waiting: 0, pastSla: 0, medianTurnaroundHours: null, markedThisWeek: 0 },
      type: null, initialId: null, canModerate: false, showOwner: false, timeZone: "Australia/Sydney",
    }));
    expect(html).toContain("Nothing waiting");
  });
});
