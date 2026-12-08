// @featuretrace:tutoring-capacity — Route-level enforcement of group size (TC-1).
// Layer: test
// Data flow: POST students / POST manage / PUT centre-settings → reserveSessionSeats → Session, Center (centre-scoped)
// Related: app/api/academic/sessions/[sessionId]/students/route.ts
//          app/api/academic/sessions/manage/route.ts
//          app/api/academic/centre-settings/route.ts
//          lib/tutoring/session-capacity.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditCreate, auditUpdate } from "@/lib/audit";
import { POST as addStudent } from "@/app/api/academic/sessions/[sessionId]/students/route";
import { POST as createSession } from "@/app/api/academic/sessions/manage/route";
import { GET as getSettings, PUT as putSettings } from "@/app/api/academic/centre-settings/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const client = {
    session: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn().mockResolvedValue([]) },
    user: { findUnique: vi.fn() },
    center: { findUnique: vi.fn(), update: vi.fn() },
    course: { findUnique: vi.fn() },
    lesson: { findFirst: vi.fn() },
    classCohort: { findUnique: vi.fn() },
    studentSessionEnrollment: { findUnique: vi.fn(), count: vi.fn(), create: vi.fn(), createMany: vi.fn() },
    $executeRaw: vi.fn(),
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((fn: (tx: typeof client) => unknown) => fn(client));
  return { prisma: client };
});

type Mocked<T> = { [K in keyof T]: T[K] extends object ? { [M in keyof T[K]]: Mock } : Mock };
const db = prisma as unknown as Mocked<{
  session: { findUnique: unknown; create: unknown };
  user: { findUnique: unknown };
  center: { findUnique: unknown; update: unknown };
  classCohort: { findUnique: unknown };
  studentSessionEnrollment: { findUnique: unknown; count: unknown; create: unknown; createMany: unknown };
}> & { $executeRaw: Mock };
const mockAuth = auth as unknown as Mock;

const asUser = (role: string, id = "u1", centerId = "c1") =>
  mockAuth.mockResolvedValue({ user: { id, role, centerId, name: "Test User" } });
const req = (url: string, method: string, body?: unknown): NextRequest =>
  new NextRequest(`http://localhost${url}`, { method, body: body === undefined ? undefined : JSON.stringify(body) });
const ctx = (sessionId: string) => ({ params: Promise.resolve({ sessionId }) });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/academic/sessions/[sessionId]/students — capacity", () => {
  beforeEach(() => {
    asUser("CENTER_ADMIN");
    db.session.findUnique.mockResolvedValue({ id: "s1", tutorId: "t1", centreId: "c1", maxStudents: 3, status: "SCHEDULED", startTime: new Date(), endTime: null, duration: 60 });
    db.user.findUnique.mockResolvedValue({ id: "st9", centerId: "c1", role: "STUDENT" });
    db.studentSessionEnrollment.findUnique.mockResolvedValue(null);
    db.center.findUnique.mockResolvedValue({ settings: { tutoring: { defaultGroupSize: 5, maxGroupSize: 25 } } });
  });

  it("refuses with 409 when the session is at its capacity", async () => {
    db.studentSessionEnrollment.count.mockResolvedValue(3);
    const res = await addStudent(req("/api/academic/sessions/s1/students", "POST", { studentId: "st9" }), ctx("s1"));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/capacity 3/);
    expect(db.studentSessionEnrollment.create).not.toHaveBeenCalled();
  });

  it("locks the session before counting so concurrent adds cannot overfill it", async () => {
    db.studentSessionEnrollment.count.mockResolvedValue(2);
    db.studentSessionEnrollment.create.mockResolvedValue({ id: "e1", student: { name: "S" } });
    const res = await addStudent(req("/api/academic/sessions/s1/students", "POST", { studentId: "st9" }), ctx("s1"));
    expect(res.status).toBe(201);
    expect(db.$executeRaw).toHaveBeenCalled();
    const lockOrder = db.$executeRaw.mock.invocationCallOrder[0];
    expect(lockOrder).toBeLessThan(db.studentSessionEnrollment.count.mock.invocationCallOrder[0]);
    expect(auditCreate).toHaveBeenCalled();
  });

  it("uses the centre default when the session has no override", async () => {
    db.session.findUnique.mockResolvedValue({ id: "s1", tutorId: "t1", centreId: "c1", maxStudents: null, status: "SCHEDULED", startTime: new Date(), endTime: null, duration: 60 });
    db.studentSessionEnrollment.count.mockResolvedValue(5);
    const res = await addStudent(req("/api/academic/sessions/s1/students", "POST", { studentId: "st9" }), ctx("s1"));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/capacity 5/);
  });
});

describe("POST /api/academic/sessions/manage — capacity", () => {
  const base = {
    title: "Maths group",
    provider: "OTHER",
    sessionMode: "PHYSICAL",
    physicalLocation: "Room 1",
    startTime: "2026-12-02T05:00:00.000Z",
    tutorId: "t1",
  };
  beforeEach(() => {
    asUser("CENTER_ADMIN");
    db.center.findUnique.mockResolvedValue({ settings: { tutoring: { defaultGroupSize: 2, maxGroupSize: 10 } } });
    db.user.findUnique.mockImplementation(({ where }: { where: { id: string } }) =>
      Promise.resolve(
        where.id === "t1"
          ? { id: "t1", centerId: "c1", role: "TEACHER" }
          : { id: where.id, centerId: "c1", role: "STUDENT" },
      ),
    );
    db.session.create.mockResolvedValue({ id: "new" });
    db.session.findUnique.mockResolvedValue({ id: "new", studentEnrollments: [] });
  });

  it("rejects more students than the session's capacity", async () => {
    const students = ["a", "b", "c"].map((studentId) => ({ studentId }));
    const res = await createSession(req("/api/academic/sessions/manage", "POST", { ...base, studentEnrollments: students }));
    expect(res.status).toBe(409);
    expect(db.session.create).not.toHaveBeenCalled();
  });

  it("rejects maxStudents above the centre maximum", async () => {
    const res = await createSession(req("/api/academic/sessions/manage", "POST", { ...base, maxStudents: 11 }));
    expect(res.status).toBe(400);
  });

  it("stores maxStudents and returns the >6 warning", async () => {
    const res = await createSession(req("/api/academic/sessions/manage", "POST", { ...base, maxStudents: 8 }));
    expect(res.status).toBe(201);
    expect(db.session.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ maxStudents: 8 }) }));
    expect((await res.json()).warnings).toEqual(["GROUP_ABOVE_EFFECTIVE_SIZE"]);
  });
});

describe("/api/academic/centre-settings", () => {
  it("returns the effective settings with the ceiling", async () => {
    asUser("TEACHER");
    db.center.findUnique.mockResolvedValue({ settings: null });
    const res = await getSettings(req("/api/academic/centre-settings", "GET"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      tutoring: { defaultGroupSize: 5, maxGroupSize: 25, lessonMinutes: 60 },
      limits: { groupSizeCeiling: 25, effectiveGroupSize: 6 },
    });
  });

  it("forbids non-admins from changing settings", async () => {
    asUser("TEACHER");
    const res = await putSettings(req("/api/academic/centre-settings", "PUT", { defaultGroupSize: 5, maxGroupSize: 10, lessonMinutes: 60 }));
    expect(res.status).toBe(403);
  });

  it("rejects a maximum above 25", async () => {
    asUser("CENTER_ADMIN");
    db.center.findUnique.mockResolvedValue({ settings: {} });
    const res = await putSettings(req("/api/academic/centre-settings", "PUT", { defaultGroupSize: 5, maxGroupSize: 30, lessonMinutes: 60 }));
    expect(res.status).toBe(400);
    expect(db.center.update).not.toHaveBeenCalled();
  });

  it("saves into settings.tutoring without touching other keys, warns above 6, and audits", async () => {
    asUser("CENTER_ADMIN");
    db.center.findUnique.mockResolvedValue({ settings: { other: 1, tutoring: { defaultGroupSize: 5, maxGroupSize: 25, lessonMinutes: 60 } } });
    db.center.update.mockResolvedValue({});
    const body = { defaultGroupSize: 8, maxGroupSize: 12, lessonMinutes: 60 };
    const res = await putSettings(req("/api/academic/centre-settings", "PUT", body));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.warnings).toEqual(["GROUP_ABOVE_EFFECTIVE_SIZE"]);
    expect(json.warningText[0]).toMatch(/not effective/);
    expect(db.center.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { settings: { other: 1, tutoring: body } },
    });
    expect(auditUpdate).toHaveBeenCalledWith(
      "u1", "Test User", "CENTER_ADMIN", "CenterSettings", "c1",
      { tutoring: { defaultGroupSize: 5, maxGroupSize: 25, lessonMinutes: 60 } },
      { tutoring: body },
      "c1",
      undefined,
    );
  });

  it("refuses a centreId in the body (tenant comes from the session)", async () => {
    asUser("CENTER_ADMIN");
    const res = await putSettings(req("/api/academic/centre-settings", "PUT", { centreId: "c2", defaultGroupSize: 5, maxGroupSize: 10, lessonMinutes: 60 }));
    expect(res.status).toBe(403);
    expect(db.center.update).not.toHaveBeenCalled();
  });
});
