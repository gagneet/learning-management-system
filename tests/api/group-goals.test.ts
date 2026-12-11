// @featuretrace:group-goals — AUD-ui-6: a tutor sets this week's shared goal for one of their classes; the students are told once.
// Layer: test
// Data flow: tests → POST /api/v1/group-goals (centre-scoped) · centreWeek (pure)
// Related: app/api/v1/group-goals/route.ts
//          lib/rewards/weekly-run.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { notifyAll } from "@/lib/notifications-db";
import { studentReadWhere } from "@/lib/tutor-student-access";
import { centreWeek } from "@/lib/rewards/weekly-run";
import { POST } from "@/app/api/v1/group-goals/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));
vi.mock("@/lib/notifications-db", () => ({ notifyAll: vi.fn(async (rows: unknown[]) => rows.length) }));
vi.mock("@/lib/academic/route-helpers", async (orig) => ({ ...(await orig<object>()), centreTimezone: vi.fn(async () => "Australia/Sydney") }));
vi.mock("@/lib/tutor-student-access", () => ({ studentReadWhere: vi.fn(async () => ({ role: "STUDENT", centerId: "c1" })) }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    classCohort: { findFirst: vi.fn() },
    user: { count: vi.fn() },
    groupGoal: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  },
}));

const m = (f: unknown) => f as Mock;
// Monday 14 Dec 2026 08:00 in Sydney = Sunday 13 Dec 21:00 UTC: the UTC week is still the one before.
const NOW = new Date("2026-12-13T21:00:00Z");
const MONDAY = "2026-12-14T00:00:00.000Z";
const as = (role: string, id = "t1", centerId: string | null = "c1") => m(auth).mockResolvedValue({ user: { id, role, centerId, name: "Priya" } });
const req = (body: unknown) => new NextRequest("http://x/api/v1/group-goals", { method: "POST", body: JSON.stringify(body) });
const body = (over: Record<string, unknown> = {}) => ({ classId: "k1", title: "Master 12 lessons together", target: 12, ...over });
const CLASS = { id: "k1", name: "Maths F–5", status: "ACTIVE", isActive: true, members: [{ studentId: "s1" }, { studentId: "s2" }] };
const goal = (data: Record<string, unknown>) => ({ id: "g1", ...data });

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  as("TEACHER");
  m(prisma.classCohort.findFirst).mockResolvedValue(CLASS);
  m(prisma.user.count).mockResolvedValue(2);
  m(prisma.groupGoal.findUnique).mockResolvedValue(null);
  m(prisma.groupGoal.create).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => goal(data));
  m(prisma.groupGoal.update).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => goal(data));
});
afterEach(() => vi.useRealTimers());

const nothingWritten = () => {
  expect(prisma.groupGoal.create).not.toHaveBeenCalled();
  expect(prisma.groupGoal.update).not.toHaveBeenCalled();
  expect(notifyAll).not.toHaveBeenCalled();
};

describe("centreWeek (pure)", () => {
  it("the week runs Monday to Sunday in the centre's zone", () => {
    const w = centreWeek(NOW, "Australia/Sydney");
    expect(w.key.toISOString()).toBe(MONDAY);
    expect(w.from.toISOString()).toBe("2026-12-13T13:00:00.000Z"); // Monday 00:00 in Sydney (AEDT)
    expect(w.daysLeft).toBe(6);
    expect(centreWeek(new Date("2026-12-20T12:59:00Z"), "Australia/Sydney")).toMatchObject({ daysLeft: 0 }); // Sunday 23:59
    expect(centreWeek(NOW, "UTC").key.toISOString()).toBe("2026-12-07T00:00:00.000Z");
  });
});

describe("POST /api/v1/group-goals", () => {
  it("negative: students, parents, the assessor and finance can't; no centre in the session → 403", async () => {
    for (const role of ["STUDENT", "PARENT", "ASSESSOR", "FINANCE_ADMIN"]) {
      as(role);
      expect((await POST(req(body()))).status, role).toBe(403);
    }
    as("TEACHER", "t1", null);
    expect((await POST(req(body()))).status).toBe(403);
    nothingWritten();
  });

  it("negative: a centreId in the body and silly fields are refused", async () => {
    expect((await POST(req(body({ centreId: "c2" })))).status).toBe(400);
    expect((await POST(req(body({ target: 0 })))).status).toBe(400);
    expect((await POST(req(body({ target: 501 })))).status).toBe(400);
    expect((await POST(req(body({ title: "  " })))).status).toBe(400);
    expect((await POST(req(body({ title: "x".repeat(121) })))).status).toBe(400);
    nothingWritten();
  });

  it("negative: another tutor's class (or another centre's) is not found", async () => {
    m(prisma.classCohort.findFirst).mockResolvedValue(null);
    expect((await POST(req(body()))).status).toBe(404);
    // The class must be in the session's centre and, for a tutor, theirs: they teach it or run a session of it that isn't cancelled.
    const where = m(prisma.classCohort.findFirst).mock.calls[0][0].where;
    expect(where).toMatchObject({ id: "k1", centreId: "c1" });
    expect(where.OR).toEqual([{ teacherId: "t1" }, { sessions: { some: { tutorId: "t1", status: { not: "CANCELLED" } } } }]);
    nothingWritten();
  });

  it("negative: a finished or cancelled class → 409", async () => {
    m(prisma.classCohort.findFirst).mockResolvedValue({ ...CLASS, status: "CANCELLED" });
    expect((await POST(req(body()))).status).toBe(409);
    m(prisma.classCohort.findFirst).mockResolvedValue({ ...CLASS, isActive: false });
    expect((await POST(req(body()))).status).toBe(409);
    nothingWritten();
  });

  it("negative: a student in the class the tutor may not read (centre switch on) → 403", async () => {
    m(prisma.user.count).mockResolvedValue(1);
    expect((await POST(req(body()))).status).toBe(403);
    expect(studentReadWhere).toHaveBeenCalled();
    expect(m(prisma.user.count).mock.calls[0][0].where.AND[1]).toEqual({ id: { in: ["s1", "s2"] } });
    nothingWritten();
  });

  it("positive: a new goal for this centre week, audited with the IP, each student told once", async () => {
    const res = await POST(new NextRequest("http://x/api/v1/group-goals", { method: "POST", body: JSON.stringify(body()), headers: { "x-real-ip": "203.0.113.9" } }));
    expect(res.status).toBe(201);
    const data = m(prisma.groupGoal.create).mock.calls[0][0].data;
    expect(data).toMatchObject({ centreId: "c1", classId: "k1", title: "Master 12 lessons together", target: 12, createdById: "t1" });
    expect(data.weekStart.toISOString()).toBe(MONDAY);
    expect(createAuditLog).toHaveBeenCalledWith(expect.objectContaining({ action: "CREATE", resourceType: "GroupGoal", resourceId: "g1", centreId: "c1", ipAddress: "203.0.113.9" }));
    const rows = m(notifyAll).mock.calls[0][0] as { userId: string; type: string; link: string }[];
    expect(rows.map((r) => r.userId)).toEqual(["s1", "s2"]);
    expect(rows.every((r) => r.type === "GROUP_GOAL_SET" && r.link === "/dashboard/student")).toBe(true);
  });

  it("edge: changing this week's goal updates it, audits before and after, and tells nobody again", async () => {
    m(prisma.groupGoal.findUnique).mockResolvedValue({ id: "g1", title: "Old", target: 8 });
    const res = await POST(req(body({ target: 10 })));
    expect(res.status).toBe(200);
    expect(m(prisma.groupGoal.update).mock.calls[0][0]).toMatchObject({ where: { id: "g1" }, data: { title: "Master 12 lessons together", target: 10 } });
    expect(createAuditLog).toHaveBeenCalledWith(expect.objectContaining({ action: "UPDATE", beforeState: { title: "Old", target: 8 } }));
    expect(notifyAll).not.toHaveBeenCalled();
  });

  it("edge: switched-off and dropped students are left out (only active members are read); an empty class → 400", async () => {
    await POST(req(body()));
    expect(m(prisma.classCohort.findFirst).mock.calls[0][0].select.members).toEqual({
      where: { status: "ACTIVE", student: { deactivatedAt: null } },
      select: { studentId: true },
    });
    vi.clearAllMocks();
    m(prisma.classCohort.findFirst).mockResolvedValue({ ...CLASS, members: [] });
    expect((await POST(req(body()))).status).toBe(400);
    nothingWritten();
  });

  it("edge: a centre leader may set a goal for any class in their centre (no own-class filter)", async () => {
    as("CENTER_SUPERVISOR", "sv1");
    expect((await POST(req(body()))).status).toBe(201);
    expect(m(prisma.classCohort.findFirst).mock.calls[0][0].where).not.toHaveProperty("OR");
  });

  it("edge: two first saves at once: the loser gets 409, no audit, nobody told twice", async () => {
    m(prisma.groupGoal.create).mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError("dup", { code: "P2002", clientVersion: "7" }));
    expect((await POST(req(body()))).status).toBe(409);
    expect(createAuditLog).not.toHaveBeenCalled();
    expect(notifyAll).not.toHaveBeenCalled();
  });
});
