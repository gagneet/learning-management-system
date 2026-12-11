// @featuretrace:homework-assign — AUD-ui-1: a tutor sets homework (students, ordered exercises, due day in the centre's zone).
// Layer: test
// Data flow: tests → homeworkFields · homeworkDueAt (pure) · POST /api/v1/homework (centre-scoped)
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate } from "@/lib/audit";
import { notifyAll } from "@/lib/notifications-db";
import { homeworkDueAt, homeworkFields } from "@/lib/homework";
import { POST } from "@/app/api/v1/homework/route";
import { parseListParams } from "@/lib/list-params";
import { TUTOR_HOMEWORK_SPEC, tutorHomeworkWhere } from "@/lib/list-specs";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn() }));
vi.mock("@/lib/notifications-db", () => ({ notifyAll: vi.fn(async (rows: unknown[]) => rows.length) }));
vi.mock("@/lib/academic/route-helpers", async (orig) => ({ ...(await orig<object>()), centreTimezone: vi.fn(async () => "Australia/Sydney") }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findMany: vi.fn() },
    exercise: { findMany: vi.fn() },
    homeworkAssignment: { create: vi.fn() },
    $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
  },
}));

const m = <T>(fn: T) => fn as unknown as Mock;
// 11 Dec 2026 14:30 UTC = 12 Dec 01:30 in Sydney: "today" differs between the two.
const NOW = new Date("2026-12-11T14:30:00Z");
const as = (role: string, id = "t1", centerId: string | null = "c1") => m(auth).mockResolvedValue({ user: { id, name: "Priya", role, centerId } });
const req = (body: unknown) => new NextRequest("http://localhost/api/v1/homework", { method: "POST", body: JSON.stringify(body) });
const body = (patch: Record<string, unknown> = {}) => ({ studentIds: ["s1", "s2"], exerciseIds: ["e1", "e2"], dueDate: "2026-12-14", ...patch });
const STUDENTS = [{ id: "s1", name: "Ruby" }, { id: "s2", name: "Noah" }];
const EXERCISES = [{ id: "e2", title: "Fractions 2", maxScore: 5 }, { id: "e1", title: "Fractions 1", maxScore: 10 }];

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  as("TEACHER");
  m(prisma.user.findMany).mockResolvedValue(STUDENTS);
  m(prisma.exercise.findMany).mockResolvedValue(EXERCISES);
  m(prisma.homeworkAssignment.create).mockImplementation(async ({ data }: { data: { studentId: string } }) => ({ id: `hw-${data.studentId}`, studentId: data.studentId }));
});
afterEach(() => vi.useRealTimers());

describe("homeworkFields (pure)", () => {
  it("negative: no students, no exercises, a bad or past day, too long a note", () => {
    expect(homeworkFields(body({ studentIds: [] }), "2026-12-12")).toEqual({ error: "Pick at least one student." });
    expect(homeworkFields(body({ exerciseIds: "e1" }), "2026-12-12")).toEqual({ error: "Pick at least one exercise." });
    expect(homeworkFields(body({ dueDate: "2026-02-30" }), "2026-12-12")).toEqual({ error: "That date isn't valid." });
    expect(homeworkFields(body({ dueDate: "2026-12-11" }), "2026-12-12")).toEqual({ error: "Pick today or a later day." });
    expect(homeworkFields(body({ notes: "x".repeat(1001) }), "2026-12-12")).toEqual({ error: "Keep the note under 1,000 characters." });
  });

  it("positive: dedupes ids, keeps the exercise order, trims the note", () => {
    expect(homeworkFields(body({ studentIds: ["s1", "s1", "s2"], exerciseIds: ["e2", "e1", "e2"], notes: "  Show working " }), "2026-12-12")).toEqual({
      data: { studentIds: ["s1", "s2"], exerciseIds: ["e2", "e1"], dueKey: "2026-12-14", notes: "Show working" },
    });
  });

  it("edge: today is fine; the due time is 23:59 that day in the centre's zone", () => {
    expect(homeworkFields(body({ dueDate: "2026-12-12" }), "2026-12-12")).toHaveProperty("data");
    expect(homeworkDueAt("2026-12-12", "Australia/Sydney").toISOString()).toBe("2026-12-12T12:59:00.000Z");
  });
});

describe("POST /api/v1/homework", () => {
  it("negative: a parent or a student can't set homework", async () => {
    for (const role of ["PARENT", "STUDENT", "ASSESSOR", "FINANCE_ADMIN"]) {
      as(role);
      expect((await POST(req(body()))).status).toBe(403);
    }
    expect(prisma.homeworkAssignment.create).not.toHaveBeenCalled();
  });

  it("negative: no centre in the session, or a centreId in the body → 403", async () => {
    as("TEACHER", "t1", null);
    expect((await POST(req(body()))).status).toBe(403);
    as("TEACHER");
    expect((await POST(req(body({ centreId: "c2" })))).status).toBe(403);
    expect(prisma.homeworkAssignment.create).not.toHaveBeenCalled();
  });

  it("negative: a student who isn't the tutor's (or is in another centre) → 404, nothing written", async () => {
    m(prisma.user.findMany).mockResolvedValue([STUDENTS[0]]);
    const res = await POST(req(body()));
    expect(res.status).toBe(404);
    const where = JSON.stringify(m(prisma.user.findMany).mock.calls[0][0].where);
    expect(where).toContain('"centerId":"c1"');
    expect(where).toContain('"tutorId":"t1"'); // tutorStudentWhere: the tutor's own students only
    expect(where).toContain('"deactivatedAt":null');
    expect(prisma.homeworkAssignment.create).not.toHaveBeenCalled();
    expect(notifyAll).not.toHaveBeenCalled();
  });

  it("negative: another centre's exercise → 404", async () => {
    m(prisma.exercise.findMany).mockResolvedValue([EXERCISES[0]]);
    expect((await POST(req(body()))).status).toBe(404);
    expect(JSON.stringify(m(prisma.exercise.findMany).mock.calls[0][0].where)).toContain('"centreId":"c1"');
    expect(prisma.homeworkAssignment.create).not.toHaveBeenCalled();
  });

  it("positive: two students → two assignments with ordered exercises, audited, each student told once", async () => {
    const res = await POST(req(body({ exerciseIds: ["e2", "e1"], notes: "Show working" })));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ data: { count: 2, ids: ["hw-s1", "hw-s2"] } });
    expect(prisma.homeworkAssignment.create).toHaveBeenCalledTimes(2);
    expect(m(prisma.homeworkAssignment.create).mock.calls[0][0].data).toMatchObject({
      centreId: "c1", studentId: "s1", exerciseId: "e2", assignedById: "t1", status: "NOT_STARTED", totalMaxScore: 15, notes: "Show working",
      dueDate: new Date("2026-12-14T12:59:00.000Z"),
      exercises: { create: [{ exerciseId: "e2", order: 0 }, { exerciseId: "e1", order: 1 }] },
    });
    expect(auditCreate).toHaveBeenCalledTimes(2);
    expect(m(auditCreate).mock.calls[0][6]).toBe("c1");
    expect(notifyAll).toHaveBeenCalledTimes(1);
    const rows = m(notifyAll).mock.calls[0][0] as { userId: string; type: string; link: string; message: string }[];
    expect(rows.map((r) => r.userId)).toEqual(["s1", "s2"]);
    expect(rows[0]).toMatchObject({ type: "HOMEWORK_ASSIGNED", link: "/dashboard/student/homework" });
    expect(rows[0].message).toBe('Priya set "Fractions 2" and 1 more. It\'s due Mon 14 Dec.');
  });

  it("positive: a centre leader may set homework for any active student of the centre", async () => {
    as("CENTER_SUPERVISOR", "sup1");
    expect((await POST(req(body()))).status).toBe(201);
    expect(JSON.stringify(m(prisma.user.findMany).mock.calls[0][0].where)).not.toContain("tutorId");
  });

  it("edge: a switched-off exercise is not offered → 404", async () => {
    m(prisma.exercise.findMany).mockResolvedValue([EXERCISES[0]]);
    await POST(req(body()));
    expect(m(prisma.exercise.findMany).mock.calls[0][0].where).toMatchObject({ isActive: true });
  });

  it("edge: due today in Sydney (still yesterday in UTC) is accepted; yesterday in Sydney (today in UTC) is not", async () => {
    expect((await POST(req(body({ dueDate: "2026-12-12" })))).status).toBe(201);
    const res = await POST(req(body({ dueDate: "2026-12-11" })));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Pick today or a later day." });
  });
});


describe("NOT-11: parents told when homework is set", () => {
  type Row = { userId: string; type: string; link: string; message: string; priority: string };
  const rows = () => m(notifyAll).mock.calls[0][0] as Row[];
  const parentRows = () => rows().filter((r) => r.type === "CHILD_HOMEWORK_ASSIGNED");

  it("negative: a student with no parent, or a deactivated parent → no parent notice and no error", async () => {
    m(prisma.user.findMany).mockResolvedValue([
      { id: "s1", name: "Ruby", parent: null },
      { id: "s2", name: "Noah", parent: { id: "p2", deactivatedAt: new Date("2026-11-01") } },
    ]);
    expect((await POST(req(body()))).status).toBe(201);
    expect(parentRows()).toEqual([]);
    expect(rows().map((r) => r.userId)).toEqual(["s1", "s2"]);
  });

  it("positive: the parent is told once, naming the child, with the due day in centre time", async () => {
    m(prisma.user.findMany).mockResolvedValue([{ id: "s1", name: "Ruby", parent: { id: "p1", deactivatedAt: null } }]);
    expect((await POST(req(body({ studentIds: ["s1"] })))).status).toBe(201);
    expect(parentRows()).toHaveLength(1);
    expect(parentRows()[0]).toMatchObject({ userId: "p1", link: "/dashboard/parent", priority: "LOW" });
    expect(parentRows()[0].message).toBe('Priya set "Fractions 1" and 1 more for Ruby. It\'s due Mon 14 Dec.');
  });

  it("edge: two children of one parent → one notice per child; ten exercises → \"and 9 more\"", async () => {
    const ids = Array.from({ length: 10 }, (_, i) => `e${i}`);
    m(prisma.exercise.findMany).mockResolvedValue(ids.map((id) => ({ id, title: `Ex ${id}`, maxScore: 1 })));
    m(prisma.user.findMany).mockResolvedValue([
      { id: "s1", name: "Ruby", parent: { id: "p1", deactivatedAt: null } },
      { id: "s2", name: "Noah", parent: { id: "p1", deactivatedAt: null } },
    ]);
    expect((await POST(req(body({ exerciseIds: ids })))).status).toBe(201);
    expect(notifyAll).toHaveBeenCalledTimes(1);
    expect(parentRows().map((r) => r.userId)).toEqual(["p1", "p1"]);
    expect(parentRows().map((r) => r.message)).toEqual([
      'Priya set "Ex e0" and 9 more for Ruby. It\'s due Mon 14 Dec.',
      'Priya set "Ex e0" and 9 more for Noah. It\'s due Mon 14 Dec.',
    ]);
  });
});

describe("tutorHomeworkWhere (the Homework list)", () => {
  const where = (sp: Record<string, string>) => tutorHomeworkWhere("t1", "c1", parseListParams(sp, TUTOR_HOMEWORK_SPEC));
  it("negative: always the tutor's own homework in their centre; an unknown status is ignored", () => {
    expect(where({ status: "EVERYTHING" })).toEqual({ assignedById: "t1", centreId: "c1" });
  });
  it("positive: To mark = handed in; Marked = graded or returned", () => {
    expect(where({ status: "SUBMITTED" })).toMatchObject({ status: "SUBMITTED" });
    expect(where({ status: "marked" })).toMatchObject({ status: { in: ["GRADED", "RETURNED"] } });
  });
  it("edge: the search is escaped (a % matches a %)", () => {
    expect(JSON.stringify(where({ q: "50%" }))).toContain('"contains":"50\\\\%"');
  });
});
