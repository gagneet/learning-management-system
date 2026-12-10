// @featuretrace:lesson-plans — LP-5c: the tutor's Suggest a change page (the lesson the centre uses, in the editor with a note).
// Layer: test
// Data flow: tests → app/dashboard/tutor/lessons/[lessonId]/suggest/page.tsx (centre-scoped)
import type { Mock } from "vitest";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SuggestLessonChangePage from "@/app/dashboard/tutor/lessons/[lessonId]/suggest/page";
import LessonPlanEditor, { type LessonPlanEditorProps } from "@/components/curriculum/LessonPlanEditor";
import { PLAN } from "./lesson-plan.fixture";

vi.mock("@/lib/curriculum/plans", () => ({ PLATFORM_PLANS: {} }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }),
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
  useRouter: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { ageAssessmentLesson: { findFirst: vi.fn() } } }));
vi.mock("@/components/navigation/PageCrumb", () => ({ default: () => null }));

const m = <T,>(fn: T) => fn as unknown as Mock;
const as = (role: string, centerId: string | null = "cA") => m(auth).mockResolvedValue({ user: { id: "u1", name: role, role, centerId } });
const open = (lessonId = "p1") => SuggestLessonChangePage({ params: Promise.resolve({ lessonId }) }) as Promise<ReactElement>;
const row = (id: string, centreId: string | null, plan = PLAN) => ({
  id, title: "Add within 20", assessmentAgeId: "age6", subject: "MATHEMATICS", lessonNumber: 3, centreId, estimatedMinutes: 30,
  contentData: { lessonPlan: plan }, skillStep: null, exercises: [{ questions: [{ question: "3 + 4 = ?" }] }],
});
function find(node: ReactNode, type: unknown): ReactElement[] {
  if (Array.isArray(node)) return node.flatMap((n) => find(n, type));
  if (!isValidElement(node)) return [];
  return [...(node.type === type ? [node] : []), ...find((node.props as { children?: ReactNode }).children, type)];
}

beforeEach(() => vi.clearAllMocks());

describe("Suggest a change page", () => {
  it("negative: a lesson of another centre (not visible) is not found", async () => {
    as("TEACHER");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(null);
    await expect(open("cB-1")).rejects.toThrow("NOT_FOUND");
  });

  it("negative: a leader is sent to the editor instead; a student to their dashboard", async () => {
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(row("p1", null)).mockResolvedValueOnce(null);
    as("CENTER_SUPERVISOR");
    await expect(open()).rejects.toThrow("REDIRECT /admin/assessments/age6/lessons/p1");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(row("p1", null)).mockResolvedValueOnce(null);
    as("STUDENT");
    await expect(open()).rejects.toThrow("REDIRECT /dashboard");
  });

  it("positive: a tutor suggests against the centre's copy when there is one, starting from its plan, with a note box", async () => {
    as("TEACHER");
    const copyPlan = { ...PLAN, objective: "I can add the Centre A way." };
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(row("p1", null)).mockResolvedValueOnce(row("cA-1", "cA", copyPlan));
    const props = find(await open(), LessonPlanEditor)[0].props as LessonPlanEditorProps;
    expect(props).toMatchObject({ action: "/api/v1/lessons/cA-1/suggestions", method: "POST", quickCheck: ["3 + 4 = ?"], noteLabel: "Why this change? (optional)" });
    expect(props.plan.objective).toBe(copyPlan.objective);
  });
});
