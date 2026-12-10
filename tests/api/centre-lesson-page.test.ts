// @featuretrace:lesson-plans — LP-5: the leader's lesson page (platform plan + Copy to my centre, or the copy in the editor).
// Layer: test
// Data flow: tests → app/admin/assessments/[levelId]/lessons/[lessonId]/page.tsx (centre-scoped)
import type { Mock } from "vitest";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import CentreLessonPage from "@/app/admin/assessments/[levelId]/lessons/[lessonId]/page";
import LessonPlanEditor, { type LessonPlanEditorProps } from "@/components/curriculum/LessonPlanEditor";
import CentreLessonActions from "@/components/curriculum/CentreLessonActions";
import { Banner } from "@/components/ui/Banner";
import { copyContentData } from "@/lib/curriculum/centre-lessons";
import type { LessonPlan } from "@/lib/curriculum/lesson-plan";
import { PLAN } from "./lesson-plan.fixture";

const { platformPlans } = vi.hoisted(() => ({ platformPlans: {} as Record<string, LessonPlan> }));
vi.mock("@/lib/curriculum/plans", () => ({ PLATFORM_PLANS: platformPlans }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }),
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
  useRouter: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { ageAssessmentLesson: { findUnique: vi.fn(), findFirst: vi.fn() } } }));
vi.mock("@/components/navigation/PageCrumb", () => ({ default: () => null }));

const m = <T,>(fn: T) => fn as unknown as Mock;
const as = (role: string, centerId: string | null = "cA") => m(auth).mockResolvedValue({ user: { id: "u1", name: role, role, centerId } });
const open = (lessonId: string, platform?: string) =>
  CentreLessonPage({ params: Promise.resolve({ levelId: "age6", lessonId }), searchParams: Promise.resolve(platform ? { platform } : {}) }) as Promise<ReactElement>;

const row = (id: string, centreId: string | null, over: Record<string, unknown> = {}) => ({
  id, title: "Add within 20", assessmentAgeId: "age6", subject: "MATHEMATICS", lessonNumber: 3, centreId, estimatedMinutes: 30,
  contentData: null, skillStep: centreId ? null : { code: "MA-ADD-1A", isActive: true }, isActive: true,
  exercises: [{ questions: [{ question: "3 + 4 = ?", answer: "7" }] }], ...over,
});

/** Every element of `type` in a JSX tree (the page's own elements, not rendered children). */
function find(node: ReactNode, type: unknown): ReactElement[] {
  if (Array.isArray(node)) return node.flatMap((n) => find(n, type));
  if (!isValidElement(node)) return [];
  const here = node.type === type ? [node] : [];
  return [...here, ...find((node.props as { children?: ReactNode }).children, type)];
}

beforeEach(() => {
  vi.clearAllMocks();
  platformPlans["MA-ADD-1A"] = PLAN;
  m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(null);
});

describe("leader's lesson page", () => {
  it("negative: a tutor is sent to their dashboard (tutors suggest; they don't edit here)", async () => {
    as("TEACHER");
    await expect(open("p1")).rejects.toThrow("REDIRECT /dashboard");
  });

  it("negative: another centre's copy is not found", async () => {
    as("CENTER_ADMIN", "cA");
    m(prisma.ageAssessmentLesson.findUnique).mockResolvedValue(row("cB-1", "cB"));
    await expect(open("cB-1")).rejects.toThrow("NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });

  it("positive: a platform lesson with no copy offers Copy to my centre", async () => {
    as("CENTER_SUPERVISOR");
    m(prisma.ageAssessmentLesson.findUnique).mockResolvedValue(row("p1", null));
    const tree = await open("p1");
    const [action] = find(tree, CentreLessonActions);
    expect(action.props).toMatchObject({ kind: "copy", lessonId: "p1", label: "Copy to my centre" });
    expect(find(tree, LessonPlanEditor)).toHaveLength(0);
  });

  it("edge: a platform lesson the centre already copied opens the copy, unless the platform version is asked for", async () => {
    as("CENTER_ADMIN");
    m(prisma.ageAssessmentLesson.findUnique).mockResolvedValue(row("p1", null));
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue({ id: "cA-1" });
    await expect(open("p1")).rejects.toThrow("REDIRECT /admin/assessments/age6/lessons/cA-1");
    const tree = await open("p1", "1");
    expect(find(tree, CentreLessonActions)).toHaveLength(0);
    expect(redirect).toHaveBeenCalledTimes(1);
  });

  it("positive: the centre's copy opens in the editor with its plan and Quick Check wording, and Use the platform version", async () => {
    as("CENTER_ADMIN");
    const centrePlan = { ...PLAN, objective: "I can add the Centre A way." };
    m(prisma.ageAssessmentLesson.findUnique).mockResolvedValue(row("cA-1", "cA", { contentData: { ...copyContentData(null, PLAN, "p1", new Date()), lessonPlan: centrePlan } }));
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(row("p1", null));
    const tree = await open("cA-1");
    const [editor] = find(tree, LessonPlanEditor);
    const props = editor.props as LessonPlanEditorProps;
    expect(props).toMatchObject({ action: "/api/v1/lessons/cA-1/plan", method: "PUT", quickCheck: ["3 + 4 = ?"] });
    expect(props.plan.objective).toBe(centrePlan.objective);
    expect(find(tree, CentreLessonActions)[0].props).toMatchObject({ kind: "revert", lessonId: "cA-1" });
    expect(find(tree, Banner)).toHaveLength(0); // the platform plan is the one copied
  });

  it("edge: the platform plan changed after the copy: the editor says so", async () => {
    as("CENTER_ADMIN");
    m(prisma.ageAssessmentLesson.findUnique).mockResolvedValue(row("cA-1", "cA", { contentData: copyContentData(null, PLAN, "p1", new Date()) }));
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(row("p1", null));
    platformPlans["MA-ADD-1A"] = { ...PLAN, objective: "I can add on a number line." };
    const tree = await open("cA-1");
    const [banner] = find(tree, Banner);
    expect(banner.props).toMatchObject({ tone: "warning", title: "Platform version changed." });
    expect((find(tree, LessonPlanEditor)[0].props as LessonPlanEditorProps).plan.objective).toBe(PLAN.objective);
  });
});
