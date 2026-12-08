// @featuretrace:parent-session — WF-14: the parent session page loads only this parent's children's rows and EXTERNAL notes,
// shows a report only once released, and is "not found" for anyone else's session.
// Layer: test
// Data flow: tests → app/dashboard/parent/sessions/[id]/page.tsx (mocked auth + Prisma) → rendered HTML (centre-scoped)
// Related: app/dashboard/parent/sessions/[id]/page.tsx
//          lib/parent-session.ts
import type { Mock } from "vitest";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ParentSessionPage from "@/app/dashboard/parent/sessions/[id]/page";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NOT_FOUND");
  }),
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT ${to}`);
  }),
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => "/dashboard/parent/sessions/se1",
}));
vi.mock("@/lib/prisma", () => ({ prisma: { session: { findFirst: vi.fn() }, center: { findUnique: vi.fn() } } }));

const m = (f: unknown) => f as Mock;
const HOUR = 3_600_000;
const enrol = (studentId: string, name: string, over: Record<string, unknown> = {}) => ({
  id: `e-${studentId}`, studentId, student: { name },
  planItems: [{ title: "Lesson 4: Fractions", status: "DONE", ageLessonId: "L4" }],
  outcomes: [{ ageLessonId: "L4", outcome: "ADVANCE" }],
  tutorNotes: [{ content: `Shared note for ${name}`, createdAt: new Date(Date.now() - HOUR), tutor: { name: "John Teacher" } }],
  report: null,
  ...over,
});
const SESSION = (over: Record<string, unknown> = {}) => ({
  id: "se1", title: "Maths", status: "COMPLETED", startTime: new Date(Date.now() - 3 * HOUR), endTime: new Date(Date.now() - 2 * HOUR), duration: 60,
  sessionMode: "PHYSICAL", centreId: "c1", tutor: { name: "John Teacher" },
  attendanceRecords: [{ studentId: "s1", status: "PRESENT", notes: null }, { studentId: "s2", status: "LATE", notes: null }],
  studentEnrollments: [enrol("s1", "Jane Johnson"), enrol("s2", "Sam Johnson")],
  ...over,
});
const render = async () => renderToStaticMarkup((await ParentSessionPage({ params: Promise.resolve({ id: "se1" }) })) as ReactElement);

beforeEach(() => {
  vi.clearAllMocks();
  m(auth).mockResolvedValue({ user: { id: "p1", role: "PARENT", centerId: "c1", name: "Robert Johnson" } });
  m(prisma.center.findUnique).mockResolvedValue({ timezone: "Australia/Sydney" });
  m(prisma.session.findFirst).mockResolvedValue(SESSION());
});

describe("/dashboard/parent/sessions/[id]", () => {
  it("scopes every row to this parent's children and loads only EXTERNAL notes", async () => {
    await render();
    const q = m(prisma.session.findFirst).mock.calls[0][0];
    expect(q.where).toEqual({ id: "se1", studentEnrollments: { some: { student: { parentId: "p1" } } } });
    expect(q.select.studentEnrollments.where).toEqual({ student: { parentId: "p1" } });
    expect(q.select.attendanceRecords.where).toEqual({ student: { parentId: "p1" } });
    expect(q.select.studentEnrollments.select.tutorNotes.where).toEqual({ visibility: "EXTERNAL" });
  });

  it("edge: two children in one session each get their own attendance, work and notes", async () => {
    const html = await render();
    expect(html).toContain("Attended");
    expect(html).toContain("Late");
    expect(html).toContain("Shared note for Jane Johnson");
    expect(html).toContain("Shared note for Sam Johnson");
    expect(html).toContain("Moves on to the next lesson next time.");
  });

  it("a report shows only once released", async () => {
    const report = (status: string) => ({ id: "r1", status, body: { attended: true, attendance: "Attended", lessons: [], stars: [] }, familyNote: "Held note" });
    m(prisma.session.findFirst).mockResolvedValueOnce(SESSION({ studentEnrollments: [enrol("s1", "Jane Johnson", { report: report("AWAITING_REVIEW") })] }));
    expect(await render()).not.toContain("Held note");
    m(prisma.session.findFirst).mockResolvedValueOnce(SESSION({ studentEnrollments: [enrol("s1", "Jane Johnson", { report: report("RELEASED") })] }));
    expect(await render()).toContain("Held note");
  });

  it("edge: cancelled, and never started (WF-5)", async () => {
    m(prisma.session.findFirst).mockResolvedValueOnce(SESSION({ status: "CANCELLED" }));
    expect(await render()).toContain("Session cancelled");
    m(prisma.session.findFirst).mockResolvedValueOnce(SESSION({ status: "SCHEDULED", attendanceRecords: [] }));
    const html = await render();
    expect(html).toContain("Waiting for the centre to confirm");
    expect(html).not.toContain("Lesson 4: Fractions");
  });

  it("negative: another family's session (no row of theirs) is not found; other roles are sent away", async () => {
    m(prisma.session.findFirst).mockResolvedValueOnce(null);
    await expect(render()).rejects.toThrow("NOT_FOUND");
    m(auth).mockResolvedValueOnce({ user: { id: "t1", role: "TEACHER", centerId: "c1" } });
    await expect(render()).rejects.toThrow("REDIRECT /dashboard");
  });
});
