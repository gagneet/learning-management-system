// @featuretrace:tutoring-workspace — TC-6: a student sees only their own session plan, with the item to work on now.
// Layer: test
// Data flow: tests → lib/tutoring/workspace.ts (centre-scoped)
// Related: lib/tutoring/workspace.ts
//          app/dashboard/student/session/[sessionId]/page.tsx
import { currentPlanItem, loadStudentWorkspace } from "@/lib/tutoring/workspace";
import type { PrismaClient } from "@prisma/client";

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

  it("WF-3a: says when the tutor ended the session for this student (null while still working)", async () => {
    findFirst.mockResolvedValue(row);
    expect((await loadStudentWorkspace(db, student, "sess1"))?.endedAt).toBeNull();
    findFirst.mockResolvedValue({ ...row, endedAt: new Date("2026-12-01T05:40:00Z") });
    expect((await loadStudentWorkspace(db, student, "sess1"))?.endedAt).toBe("2026-12-01T05:40:00.000Z");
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
