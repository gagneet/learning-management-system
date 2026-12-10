// @featuretrace:lesson-plans — LP-3: the student lesson page's payload (studentView only), its way in and its edges.
// Layer: test
// Data flow: tests → app/dashboard/student/lessons/[lessonId]/page.tsx · StudentLessonClient (centre-scoped)
// Related: app/dashboard/student/lessons/[lessonId]/page.tsx
//          app/dashboard/student/lessons/[lessonId]/StudentLessonClient.tsx
import type { Mock } from "vitest";
import { isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement as h } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { loadStudentLesson } from "@/lib/curriculum/student-lesson-db";
import StudentLessonPage from "@/app/dashboard/student/lessons/[lessonId]/page";
import StudentLessonClient, { type StudentLessonProps } from "@/app/dashboard/student/lessons/[lessonId]/StudentLessonClient";
import { studentView } from "@/lib/curriculum/lesson-plan";
import { PLAN } from "./lesson-plan.fixture";

vi.mock("next/navigation", () => ({ redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }) }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/curriculum/student-lesson-db", () => ({ loadStudentLesson: vi.fn() }));
vi.mock("@/lib/student-context", () => ({ studentContext: vi.fn().mockResolvedValue({ tier: "tier1", audience: "young", tz: "Australia/Sydney" }) }));
vi.mock("@/components/navigation/PageCrumb", () => ({ default: () => null }));
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => h("a", { href, ...rest }, children) }));

const m = <T,>(fn: T) => fn as unknown as Mock;
const lesson = { id: "L1", title: "Add within 20", subject: "MATHEMATICS" };
const access = (over: Record<string, unknown> = {}) => ({ lesson, plan: PLAN, quickCheckId: "qc1", placementId: "pl1", item: null, ...over });
const open = (item?: string) => StudentLessonPage({ params: Promise.resolve({ lessonId: "L1" }), searchParams: Promise.resolve(item ? { item } : {}) });
const clientProps = (tree: ReactElement): StudentLessonProps => {
  const kids = (tree.props as { children: ReactElement[] }).children;
  const el = kids.find((k) => isValidElement(k) && k.type === StudentLessonClient)!;
  return el.props as StudentLessonProps;
};

beforeEach(() => {
  vi.clearAllMocks();
  m(auth).mockResolvedValue({ user: { id: "s1", role: "STUDENT", centerId: "cA" } });
});

describe("student lesson page", () => {
  it("negative: a lesson the student may not open sends them back to their levels", async () => {
    m(loadStudentLesson).mockResolvedValue(null);
    await expect(open()).rejects.toThrow("REDIRECT /dashboard/student/assessment");
    expect(redirect).toHaveBeenCalled();
  });

  it("negative: the page payload is studentView: no support, no practice or worked answers", async () => {
    m(loadStudentLesson).mockResolvedValue(access());
    const props = clientProps((await open()) as ReactElement);
    expect(props.plan).toEqual(studentView(PLAN));
    const text = JSON.stringify(props);
    expect(text).not.toContain(PLAN.support!);
    expect(text).not.toContain("7 (3 + 4 = 7)");
    expect(text).not.toContain("13 (8 + 5 = 13)");
    expect(props.quickCheckHref).toBe(`/dashboard/student/exercises/qc1?back=${encodeURIComponent("/dashboard/student/assessment/pl1/lesson/L1")}`);
  });

  it("positive: from a plan item the Quick Check is filed under the session", async () => {
    m(loadStudentLesson).mockResolvedValue(access({ item: { id: "i1", enrollmentId: "e1", sessionId: "sess1", canWork: true, ended: false } }));
    const props = clientProps((await open("i1")) as ReactElement);
    expect(loadStudentLesson).toHaveBeenCalledWith(expect.objectContaining({ id: "s1" }), "L1", "i1");
    expect(props.quickCheckHref).toBe("/dashboard/student/exercises/qc1?enrollment=e1");
    expect(props.backHref).toBe("/dashboard/student/session/sess1");
    expect(props.itemId).toBe("i1");
  });

  it("edge: no plan goes straight to the Quick Check", async () => {
    m(loadStudentLesson).mockResolvedValue(access({ plan: null }));
    await expect(open()).rejects.toThrow(/REDIRECT \/dashboard\/student\/exercises\/qc1/);
  });

  it("edge: ended for the student → the lesson reads, the Quick Check is closed", async () => {
    m(loadStudentLesson).mockResolvedValue(access({ item: { id: "i1", enrollmentId: "e1", sessionId: "sess1", canWork: false, ended: true } }));
    const props = clientProps((await open("i1")) as ReactElement);
    expect(props.quickCheckHref).toBeNull();
    expect(props.readOnlyNote).toMatch(/finished this session for you/);
  });

  it("positive: Learn first, Read to me for 5–8, Skip to the Quick Check offered", async () => {
    m(loadStudentLesson).mockResolvedValue(access());
    const props = clientProps((await open()) as ReactElement);
    const html = renderToStaticMarkup(h(StudentLessonClient, props));
    expect(html).toContain(">Learn<");
    expect(html).toContain("Read to me");
    expect(html).toContain("Skip to the Quick Check");
    expect(html).toContain(PLAN.objective);
    expect(html).not.toContain(PLAN.teach.explain);
  });
});

describe("level lesson page (LessonDetailClient)", () => {
  it("offers Learn the lesson only when the lesson has a plan", async () => {
    const { LessonDetailClient } = await import("@/app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/LessonDetailClient");
    const props = {
      placementId: "pl1",
      timeZone: "Australia/Sydney",
      placement: { id: "pl1", subject: "MATHEMATICS", lessonsCompleted: 0, lessonsRequired: 8, readyForPromotion: false, currentAge: { displayLabel: "6", australianYear: "Year 1" } },
      lesson: { id: "L1", lessonNumber: 3, title: "Add", description: null, learningObjectives: null, difficultyScore: 20, estimatedMinutes: 30, curriculumCode: null, strandArea: null, subject: "MATHEMATICS" },
      completion: null,
      prevLesson: null,
      nextLesson: null,
      totalLessons: 8,
    };
    expect(renderToStaticMarkup(h(LessonDetailClient, { ...props, learnHref: "/dashboard/student/lessons/L1" }))).toContain('href="/dashboard/student/lessons/L1"');
    expect(renderToStaticMarkup(h(LessonDetailClient, props))).not.toContain("Learn the lesson");
  });
});
