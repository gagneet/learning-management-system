// @featuretrace:lesson-plans — LP-2: the lesson plan for the tutor (route, centre copy, view).
// Layer: test
// Data flow: tests → GET /api/v1/lesson-plans/[lessonId] · effectivePlanLessons · LessonPlanView (centre-scoped)
import type { Mock } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { GET } from "@/app/api/v1/lesson-plans/[lessonId]/route";
import LessonPlanView from "@/components/curriculum/LessonPlanView";
import type { LessonPlan } from "@/lib/curriculum/lesson-plan";
import { PLAN } from "./lesson-plan.fixture";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { ageAssessmentLesson: { findUnique: vi.fn(), findMany: vi.fn() } } }));
vi.mock("@/lib/curriculum/plans", () => ({ PLATFORM_PLANS: {} }));

const m = <T,>(fn: T) => fn as unknown as Mock;
const as = (role: string, centerId: string | null = "cA") => m(auth).mockResolvedValue({ user: { id: "u1", name: role, role, centerId } });
const call = (lessonId: string) => GET(new NextRequest(`http://localhost/api/v1/lesson-plans/${lessonId}`), { params: Promise.resolve({ lessonId }) });

const row = (id: string, centreId: string | null, plan: LessonPlan | null) => ({
  id,
  title: `Year 1 — Add and subtract within 20${centreId ? " (centre)" : ""}`,
  assessmentAgeId: "age6",
  subject: "MATHEMATICS",
  lessonNumber: 3,
  centreId,
  estimatedMinutes: 30,
  contentData: plan ? { lessonPlan: plan } : null,
  skillStep: { code: "MA-ADD-1A", isActive: true },
});
const centrePlan: LessonPlan = { ...PLAN, objective: "I can add the Centre A way." };

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.ageAssessmentLesson.findMany).mockResolvedValue([]);
});

describe("GET /api/v1/lesson-plans/[lessonId]", () => {
  it("401 without a session", async () => {
    m(auth).mockResolvedValue(null);
    expect((await call("p1")).status).toBe(401);
  });

  it.each(["STUDENT", "PARENT", "FINANCE_ADMIN"])("403 for %s: the plan is for staff", async (role) => {
    as(role);
    m(prisma.ageAssessmentLesson.findUnique).mockResolvedValue(row("p1", null, PLAN));
    expect((await call("p1")).status).toBe(403);
    expect(prisma.ageAssessmentLesson.findUnique).not.toHaveBeenCalled();
  });

  it("a tutor of centre A never sees centre B's copy", async () => {
    as("TEACHER", "cA");
    m(prisma.ageAssessmentLesson.findUnique).mockResolvedValue(row("cB-1", "cB", centrePlan));
    expect((await call("cB-1")).status).toBe(404);
  });

  it("returns the platform lesson's plan", async () => {
    as("TEACHER", "cA");
    const p = row("p1", null, PLAN);
    m(prisma.ageAssessmentLesson.findUnique).mockResolvedValue(p);
    m(prisma.ageAssessmentLesson.findMany).mockResolvedValue([p]);
    const res = await call("p1");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ lessonId: "p1", stepCode: "MA-ADD-1A", plan: { objective: PLAN.objective } });
  });

  it("the centre copy replaces the platform plan for that centre, and only visible rows are read", async () => {
    as("CENTER_SUPERVISOR", "cA");
    const p = row("p1", null, PLAN);
    m(prisma.ageAssessmentLesson.findUnique).mockResolvedValue(p);
    m(prisma.ageAssessmentLesson.findMany).mockResolvedValue([p, row("cA-1", "cA", centrePlan)]);
    const body = await (await call("p1")).json();
    expect(body.lessonId).toBe("cA-1");
    expect(body.plan.objective).toBe(centrePlan.objective);
    const where = m(prisma.ageAssessmentLesson.findMany).mock.calls[0][0].where;
    expect(JSON.stringify(where)).toContain('"centreId":"cA"');
    expect(JSON.stringify(where)).not.toContain("cB");
  });

  it("404 when the lesson has no plan", async () => {
    as("TEACHER", "cA");
    const p = { ...row("p1", null, null), skillStep: null };
    m(prisma.ageAssessmentLesson.findUnique).mockResolvedValue(p);
    m(prisma.ageAssessmentLesson.findMany).mockResolvedValue([p]);
    expect((await call("p1")).status).toBe(404);
  });
});

describe("LessonPlanView", () => {
  const html = (plan: LessonPlan) => renderToStaticMarkup(h(LessonPlanView, { plan }));

  it("shows every part of the plan, with worked-example answers for staff", () => {
    const out = html(PLAN);
    for (const text of [PLAN.objective, PLAN.successCriteria[0], "Warm-up", "Teach", "We do", "You do", "Fast finisher", "If a student is stuck", PLAN.support!, "Counters", "13 (8 + 5 = 13)", "30 min"])
      expect(out, text).toContain(text);
  });

  it("leaves out the fast-finisher and support when the plan has none", () => {
    const { fastFinisher: _f, support: _s, ...rest } = PLAN;
    const out = html(rest);
    expect(out).not.toContain("Fast finisher");
    expect(out).not.toContain("If a student is stuck");
  });

  it("lists a very long resource list in full", () => {
    const resources = Array.from({ length: 12 }, (_, i) => `Resource number ${i + 1}`);
    const out = html({ ...PLAN, resources });
    for (const r of resources) expect(out).toContain(r);
  });

  it("keeps each worked example together when printed", () => {
    expect(html(PLAN)).toMatch(/<li[^>]*break-inside-avoid[^>]*>.*8 \+ 5 = \?/s);
  });
});
