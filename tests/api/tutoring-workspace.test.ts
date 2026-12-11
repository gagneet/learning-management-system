// @featuretrace:tutoring-workspace — TC-6: a student sees only their own session plan, with the item to work on now.
// Layer: test
// Data flow: tests → lib/tutoring/workspace.ts (centre-scoped)
// Related: lib/tutoring/workspace.ts
//          app/dashboard/student/session/[sessionId]/page.tsx
import { currentPlanItem } from "@/lib/tutoring/plan-item";
import { loadStudentWorkspace } from "@/lib/tutoring/workspace";
import type { PrismaClient } from "@prisma/client";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import StudentWorkspace from "@/components/tutoring/StudentWorkspace";
import type { StudentWorkspaceView } from "@/lib/tutoring/workspace";
import { PLAN } from "./lesson-plan.fixture";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

type Item = { id: string; order: number; status: "TODO" | "IN_PROGRESS" | "DONE" | "SKIPPED" };
const item = (id: string, order: number, status: Item["status"]): Item => ({ id, order, status });

describe("currentPlanItem", () => {
  it("is the item already in progress, wherever it sits", () => {
    expect(currentPlanItem([item("a", 0, "TODO"), item("b", 1, "IN_PROGRESS")])?.id).toBe("b");
  });

  it("otherwise is the first item still to do, by order", () => {
    expect(currentPlanItem([item("c", 2, "TODO"), item("a", 0, "DONE"), item("b", 1, "TODO")])?.id).toBe("b");
  });

  it("is null once everything is done or skipped", () => {
    expect(currentPlanItem([item("a", 0, "DONE"), item("b", 1, "SKIPPED")])).toBeNull();
  });

  it("is null for an empty plan, and leaves the caller's array in its order", () => {
    expect(currentPlanItem([])).toBeNull();
    const items = [item("b", 1, "TODO"), item("a", 0, "TODO")];
    expect(currentPlanItem(items)?.id).toBe("a");
    expect(items.map((i) => i.id)).toEqual(["b", "a"]);
  });
});

describe("loadStudentWorkspace", () => {
  const findFirst = vi.fn();
  const db = { studentSessionEnrollment: { findFirst } } as unknown as PrismaClient;
  const student = { id: "s1", centerId: "c1" };

  const row = {
    id: "e1",
    session: {
      id: "sess1",
      title: "Tuesday Maths",
      status: "LIVE",
      startTime: new Date("2026-12-01T05:00:00Z"),
      sessionMode: "PHYSICAL",
      meetingLink: null,
      videoRoomUrl: null,
      tutor: { name: "Ms Tutor" },
      centre: { timezone: "Australia/Perth" },
    },
    planItems: [
      { id: "p2", order: 1, kind: "TUTOR_LED", title: "With the tutor", startMinute: 15, plannedMinutes: 15, status: "TODO", exerciseId: null, exercise: null, ageLesson: { title: "Fractions" } },
      { id: "p1", order: 0, kind: "COMPUTER", title: "Computer practice", startMinute: 0, plannedMinutes: 15, status: "IN_PROGRESS", exerciseId: "x1", exercise: { title: "Quick practice", isActive: true }, ageLesson: { title: "Fractions" } },
    ],
    helpRequests: [{ id: "h1", status: "PENDING" }],
  };

  beforeEach(() => findFirst.mockReset());

  it("looks the enrolment up by session, the signed-in student and their centre only", async () => {
    findFirst.mockResolvedValue(null);
    await loadStudentWorkspace(db, student, "sess1");
    expect(findFirst.mock.calls[0][0].where).toEqual({ sessionId: "sess1", studentId: "s1", centreId: "c1" });
  });

  it("returns null without querying when the student has no centre", async () => {
    expect(await loadStudentWorkspace(db, { id: "s1", centerId: null }, "sess1")).toBeNull();
    expect(findFirst).not.toHaveBeenCalled();
  });

  it("returns null when the student is not enrolled (the page then 404s)", async () => {
    findFirst.mockResolvedValue(null);
    expect(await loadStudentWorkspace(db, student, "someone-elses")).toBeNull();
  });

  it("returns the plan in order, the current item, the lesson and any open help request", async () => {
    findFirst.mockResolvedValue(row);
    const ws = await loadStudentWorkspace(db, student, "sess1");
    expect(ws?.items.map((i) => i.id)).toEqual(["p1", "p2"]);
    expect(ws?.currentItemId).toBe("p1");
    expect(ws?.lessonTitle).toBe("Fractions");
    expect(ws?.items[0]).toMatchObject({ exerciseId: "x1", exerciseTitle: "Quick practice" });
    expect(ws?.openHelpRequest).toEqual({ id: "h1", status: "PENDING" });
    expect(ws?.session).toMatchObject({ title: "Tuesday Maths", tutorName: "Ms Tutor", startTime: "2026-12-01T05:00:00.000Z" });
  });

  it("LP-3: an item whose level lesson has a plan offers the lesson; one without a plan does not", async () => {
    const withPlan = { title: "Add", centreId: "c1", estimatedMinutes: 30, contentData: { lessonPlan: PLAN }, skillStep: null };
    findFirst.mockResolvedValue({ ...row, planItems: [{ ...row.planItems[1], ageLessonId: "L1", ageLesson: withPlan }, { ...row.planItems[0], ageLessonId: "L2" }] });
    const ws = await loadStudentWorkspace(db, student, "sess1");
    expect(ws?.items.map((i) => i.lessonId)).toEqual(["L1", null]);
    const html = renderToStaticMarkup(createElement(StudentWorkspace, { ws: ws! }));
    expect(html).toContain('href="/dashboard/student/lessons/L1?item=p1"');
    expect(html).toContain("Learn the lesson");
  });

  it("WF-3a: says when the tutor ended the session for this student (null while still working)", async () => {
    findFirst.mockResolvedValue(row);
    expect((await loadStudentWorkspace(db, student, "sess1"))?.endedAt).toBeNull();
    findFirst.mockResolvedValue({ ...row, endedAt: new Date("2026-12-01T05:40:00Z") });
    expect((await loadStudentWorkspace(db, student, "sess1"))?.endedAt).toBe("2026-12-01T05:40:00.000Z");
  });

  it("WF-6: tells a student marked Absent, with the catch-up once it exists; only their own register row is read", async () => {
    findFirst.mockResolvedValue(null);
    await loadStudentWorkspace(db, student, "sess1");
    expect(findFirst.mock.calls[0][0].select.session.select.attendanceRecords.where).toEqual({ studentId: "s1" });
    findFirst.mockResolvedValue(row);
    expect((await loadStudentWorkspace(db, student, "sess1"))?.absence).toBeNull();
    const withRegister = (status: string, catchUpPackage: { id: string } | null) => ({ ...row, session: { ...row.session, attendanceRecords: [{ status, catchUpPackage }] } });
    findFirst.mockResolvedValue(withRegister("ABSENT", null));
    expect((await loadStudentWorkspace(db, student, "sess1"))?.absence).toEqual({ catchUpId: null });
    findFirst.mockResolvedValue(withRegister("ABSENT", { id: "cu1" }));
    expect((await loadStudentWorkspace(db, student, "sess1"))?.absence).toEqual({ catchUpId: "cu1" });
    // Negative: Present, Late or Excused is not an absence to tell them about here.
    findFirst.mockResolvedValue(withRegister("EXCUSED", { id: "cu1" }));
    expect((await loadStudentWorkspace(db, student, "sess1"))?.absence).toBeNull();
  });

  it("carries the centre's timezone so the screen shows centre time; an invalid one falls back to the default", async () => {
    findFirst.mockResolvedValue(row);
    expect((await loadStudentWorkspace(db, student, "sess1"))?.session.timeZone).toBe("Australia/Perth");
    findFirst.mockResolvedValue({ ...row, session: { ...row.session, centre: { timezone: "Nowhere/Land" } } });
    expect((await loadStudentWorkspace(db, student, "sess1"))?.session.timeZone).toBe("Australia/Sydney");
  });

  it("only asks for help requests that are still open", async () => {
    findFirst.mockResolvedValue(null);
    await loadStudentWorkspace(db, student, "sess1");
    expect(findFirst.mock.calls[0][0].select.helpRequests.where).toEqual({ status: { in: ["PENDING", "ACKNOWLEDGED", "IN_PROGRESS"] } });
  });

  it("does not offer an inactive exercise", async () => {
    findFirst.mockResolvedValue({
      ...row,
      planItems: [{ ...row.planItems[1], exercise: { title: "Old", isActive: false } }],
    });
    const ws = await loadStudentWorkspace(db, student, "sess1");
    expect(ws?.items[0].exerciseId).toBeNull();
  });
});

// WF-6: the student's own screen says they were marked absent, linking the catch-up once it exists.
describe("StudentWorkspace: marked absent", () => {
  const ws = (absence: { catchUpId: string | null } | null): StudentWorkspaceView => ({
    enrollmentId: "e1",
    session: {
      id: "sess1",
      title: "Tuesday Maths",
      status: "LIVE",
      startTime: "2026-12-01T05:00:00.000Z",
      timeZone: "Australia/Sydney",
      sessionMode: "PHYSICAL",
      meetingLink: null,
      videoRoomUrl: null,
      tutorName: "Ms Tutor",
    },
    lessonTitle: null,
    items: [],
    currentItemId: null,
    openHelpRequest: null,
    endedAt: null,
    absence,
  });
  const html = (a: { catchUpId: string | null } | null): string => renderToStaticMarkup(createElement(StudentWorkspace, { ws: ws(a) }));

  it("positive: marked absent, with the catch-up linked", () => {
    const out = html({ catchUpId: "cu1" });
    expect(out).toContain("Your tutor has marked you absent from this session.");
    expect(out).toContain('href="/dashboard/student/catchups/cu1"');
  });
  it("edge: no catch-up yet (made when the session ends): tells them to speak up if they are here", () => {
    const out = html({ catchUpId: null });
    expect(out).toContain("Your tutor has marked you absent from this session.");
    expect(out).toContain("If you are here, tell your tutor.");
  });
  it("negative: not absent, no message", () => {
    expect(html(null)).not.toContain("marked you absent");
  });
});
