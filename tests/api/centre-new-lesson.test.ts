// @featuretrace:lesson-plans — LP-5b: a leader writes a new lesson for a level (POST /api/v1/assessment-levels/[id]/lessons with a plan).
// Layer: test
// Data flow: tests → POST /api/v1/assessment-levels/[id]/lessons (centre-scoped)
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate } from "@/lib/audit";
import { POST } from "@/app/api/v1/assessment-levels/[id]/lessons/route";
import NewCentreLessonPage from "@/app/admin/assessments/[levelId]/lessons/new/page";
import LessonPlanEditor, { type LessonPlanEditorProps } from "@/components/curriculum/LessonPlanEditor";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { PLAN } from "./lesson-plan.fixture";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }),
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
  useRouter: vi.fn(),
}));
vi.mock("@/components/navigation/PageCrumb", () => ({ default: () => null }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));
vi.mock("@/lib/curriculum/plans", () => ({ PLATFORM_PLANS: {} }));
vi.mock("@/lib/prisma", () => {
  const prisma = {
    assessmentAge: { findUnique: vi.fn() },
    ageAssessmentLesson: { findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(),
  };
  prisma.$transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn(prisma));
  return { prisma };
});

const m = <T,>(fn: T) => fn as unknown as Mock;
const as = (role: string, centerId: string | null = "cA") => m(auth).mockResolvedValue({ user: { id: "u1", name: role, role, centerId } });
const post = (body: object, query = "") =>
  POST(new NextRequest(`http://localhost/api/v1/assessment-levels/age6/lessons${query}`, { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }), { params: Promise.resolve({ id: "age6" }) });
const lesson = { subject: "MATHEMATICS", lessonNumber: 9, title: "Money: making $1", estimatedMinutes: 30, plan: PLAN };

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.assessmentAge.findUnique).mockResolvedValue({ id: "age6" });
  m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(null);
  m(prisma.ageAssessmentLesson.create).mockImplementation(({ data }: { data: object }) => Promise.resolve({ id: "new1", ...data }));
  m(prisma.ageAssessmentLesson.update).mockImplementation(({ data }: { data: object }) => Promise.resolve({ id: "old1", ...data }));
});

describe("POST /api/v1/assessment-levels/[id]/lessons with a plan (write a new lesson)", () => {
  it("negative: a tutor cannot write a lesson", async () => {
    as("TEACHER");
    expect((await post(lesson)).status).toBe(403);
  });

  it("negative: an invalid plan is refused with every field error, nothing written", async () => {
    as("CENTER_SUPERVISOR");
    const res = await post({ ...lesson, plan: { ...PLAN, objective: "", successCriteria: [] } });
    expect(res.status).toBe(400);
    expect((await res.json()).errors).toEqual(expect.arrayContaining(["objective is required", "successCriteria needs 1 to 5 entries"]));
    expect(prisma.ageAssessmentLesson.create).not.toHaveBeenCalled();
  });

  it("negative: a plan longer than the lesson's minutes is refused; so is a plan smuggled in contentData", async () => {
    as("CENTER_ADMIN");
    expect((await post({ ...lesson, estimatedMinutes: 20 })).status).toBe(400);
    const { plan: _p, ...rest } = lesson;
    expect((await post({ ...rest, contentData: { lessonPlan: { version: 2 } } })).status).toBe(400);
  });

  it("positive: writes the centre's lesson with its plan; the centre comes from the session, not ?centreId or the body", async () => {
    as("CENTER_ADMIN", "cA");
    const res = await post({ ...lesson, centreId: "cB" }, "?centreId=cB");
    expect(res.status).toBe(201);
    const data = m(prisma.ageAssessmentLesson.create).mock.calls[0][0].data;
    expect(data).toMatchObject({ centreId: "cA", assessmentAgeId: "age6", subject: "MATHEMATICS", lessonNumber: 9, title: "Money: making $1", isActive: true });
    expect(data.contentData.lessonPlan).toEqual(PLAN);
    expect(auditCreate).toHaveBeenCalledWith("u1", "CENTER_ADMIN", "CENTER_ADMIN", "AgeAssessmentLesson", "new1", expect.objectContaining({ centreId: "cA", lessonNumber: 9 }), "cA", undefined);
  });

  it("edge: writing over a lesson the centre switched off brings it back, other contentData kept", async () => {
    as("CENTER_ADMIN", "cA");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue({ id: "old1", estimatedMinutes: 30, contentData: { videos: ["v"] } });
    const { estimatedMinutes: _e, ...rest } = lesson;
    expect((await post(rest)).status).toBe(201);
    const upd = m(prisma.ageAssessmentLesson.update).mock.calls[0][0];
    expect(upd.data.isActive).toBe(true);
    expect(upd.data.contentData).toEqual({ videos: ["v"], lessonPlan: PLAN });
  });
});

function find(node: ReactNode, type: unknown): ReactElement[] {
  if (Array.isArray(node)) return node.flatMap((n) => find(n, type));
  if (!isValidElement(node)) return [];
  return [...(node.type === type ? [node] : []), ...find((node.props as { children?: ReactNode }).children, type)];
}
const openNew = (subject = "MATHEMATICS") =>
  NewCentreLessonPage({ params: Promise.resolve({ levelId: "age6" }), searchParams: Promise.resolve({ subject }) }) as Promise<ReactElement>;

describe("Write a new lesson page", () => {
  it("negative: a tutor (and the super admin, whose lessons are platform ones) goes back to the level", async () => {
    as("TEACHER");
    await expect(openNew()).rejects.toThrow("REDIRECT /admin/assessments/age6");
    as("SUPER_ADMIN");
    await expect(openNew()).rejects.toThrow("REDIRECT /admin/assessments/age6");
  });

  it("positive: the editor posts the next free number for the centre (its own lessons counted, platform ones replaced)", async () => {
    as("CENTER_SUPERVISOR", "cA");
    const l = (n: number, centreId: string | null = null) => ({ assessmentAgeId: "age6", subject: "MATHEMATICS", lessonNumber: n, centreId, estimatedMinutes: 30 });
    m(prisma.ageAssessmentLesson.findMany).mockResolvedValue([l(1), l(2), l(2, "cA"), l(3)]);
    const tree = await openNew();
    const props = find(tree, LessonPlanEditor)[0].props as LessonPlanEditorProps;
    expect(props).toMatchObject({ action: "/api/v1/assessment-levels/age6/lessons", method: "POST", extra: { subject: "MATHEMATICS", lessonNumber: 4, estimatedMinutes: 30 } });
    expect(JSON.stringify(m(prisma.ageAssessmentLesson.findMany).mock.calls[0][0].where)).toContain('"centreId":"cA"');
  });

  it("edge: an unknown subject is not found", async () => {
    as("CENTER_ADMIN");
    await expect(openNew("HISTORY")).rejects.toThrow("NOT_FOUND");
  });
});
