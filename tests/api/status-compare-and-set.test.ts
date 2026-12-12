// @featuretrace:status-compare-and-set — AUD-security-4 (B-M1, B-M3): the session PUT and the help-request PATCH write only
//                                        while the row still has the status they validated; otherwise 409, nothing changed.
// Layer: test
// Data flow: tests → PUT sessions/[sessionId], PATCH help-requests/[id] → conditional write on status (centre-scoped)
// Related: app/api/academic/sessions/[sessionId]/route.ts
//          app/api/academic/help-requests/[id]/route.ts
//          lib/help-requests-db.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { ensureCatchUpsForSessions } from "@/lib/catchups";
import { PUT as putSession } from "@/app/api/academic/sessions/[sessionId]/route";
import { PATCH as patchHelp } from "@/app/api/academic/help-requests/[id]/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));
vi.mock("@/lib/catchups", () => ({ ensureCatchUpsForSessions: vi.fn().mockResolvedValue([]) }));
vi.mock("@/lib/prisma", () => {
  const client = {
    session: { findUnique: vi.fn(), update: vi.fn(), findMany: vi.fn().mockResolvedValue([]) },
    helpRequest: { findUnique: vi.fn(), updateManyAndReturn: vi.fn() },
    studentSessionEnrollment: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
    notification: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
    center: { findUnique: vi.fn().mockResolvedValue({ timezone: "Australia/Sydney", settings: {} }) },
    $executeRaw: vi.fn(),
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((fn: (tx: typeof client) => unknown) => fn(client));
  return { prisma: client };
});

const db = prisma as unknown as {
  session: Record<"findUnique" | "update", Mock>;
  helpRequest: Record<"findUnique" | "updateManyAndReturn", Mock>;
  studentSessionEnrollment: Record<"updateMany", Mock>;
};
const as = (role: string, id = "t1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId: "c1", name: "U" } });
const req = (url: string, method: string, body: unknown): NextRequest =>
  new NextRequest(`http://x${url}`, { method, body: JSON.stringify(body) });
const put = (body: unknown) => putSession(req("/api/academic/sessions/sess1", "PUT", body), { params: Promise.resolve({ sessionId: "sess1" }) });
const patch = (body: unknown) => patchHelp(req("/api/v1/help-requests/h1", "PATCH", body), { params: Promise.resolve({ id: "h1" }) });

const START = new Date("2026-12-08T05:00:00Z");
const sessionRow = (status: string) => ({
  id: "sess1", tutorId: "t1", centreId: "c1", status, title: "Maths", startTime: START, endTime: null, duration: 60,
  sessionMode: "ONLINE", physicalLocation: null, studentEnrollments: [],
});
const notFound = () => new Prisma.PrismaClientKnownRequestError("No record was found for an update.", { code: "P2025", clientVersion: "7" });
const helpRow = (status: string) => ({
  id: "h1", studentId: "s1", centreId: "c1", status, acknowledgedAt: null, resolvedAt: null, resolvedById: null, responseText: null,
});

beforeEach(() => {
  vi.clearAllMocks();
  as("TEACHER");
});

describe("session PUT is compare-and-set on status (B-M1)", () => {
  it("writes only while the session still has the status it validated", async () => {
    db.session.findUnique.mockResolvedValue(sessionRow("SCHEDULED"));
    db.session.update.mockResolvedValue({ ...sessionRow("LIVE"), studentEnrollments: [] });
    expect((await put({ status: "LIVE" })).status).toBe(200);
    expect(db.session.update.mock.calls[0][0].where).toEqual({ id: "sess1", status: "SCHEDULED" });
    expect(auditUpdate).toHaveBeenCalledTimes(1);
  });

  it("neg: cancelled meanwhile, then Start → 409, no audit, no end-for-all", async () => {
    as("CENTER_SUPERVISOR", "sup1");
    db.session.findUnique.mockResolvedValue(sessionRow("SCHEDULED"));
    db.session.update.mockRejectedValue(notFound());
    const res = await put({ status: "COMPLETED" });
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/changed/);
    expect(auditUpdate).not.toHaveBeenCalled();
    expect(ensureCatchUpsForSessions).not.toHaveBeenCalled();
  });

  it("edge: a title-only edit is conditional too, so it can't land after the session ended meanwhile", async () => {
    db.session.findUnique.mockResolvedValue(sessionRow("LIVE"));
    db.session.update.mockRejectedValue(notFound());
    expect((await put({ title: "New" })).status).toBe(409);
    expect(db.session.update.mock.calls[0][0].where).toEqual({ id: "sess1", status: "LIVE" });
  });

  it("other database errors still answer 500", async () => {
    db.session.findUnique.mockResolvedValue(sessionRow("SCHEDULED"));
    db.session.update.mockRejectedValue(new Error("boom"));
    expect((await put({ status: "LIVE" })).status).toBe(500);
  });
});

describe("help-request PATCH is compare-and-set on status (B-M3)", () => {
  it("pos: a normal move writes with the validated status in the where", async () => {
    db.helpRequest.findUnique.mockResolvedValueOnce(helpRow("PENDING")).mockResolvedValueOnce(helpRow("IN_PROGRESS"));
    db.helpRequest.updateManyAndReturn.mockResolvedValue([{ id: "h1" }]);
    expect((await patch({ status: "IN_PROGRESS" })).status).toBe(200);
    expect(db.helpRequest.updateManyAndReturn.mock.calls[0][0].where).toEqual({ id: "h1", status: "PENDING" });
  });

  it("edge: cancelled by end-for-student meanwhile, then Helping now → 409, stays cancelled, no audit", async () => {
    db.helpRequest.findUnique.mockResolvedValue(helpRow("PENDING"));
    db.helpRequest.updateManyAndReturn.mockResolvedValue([]);
    const res = await patch({ status: "IN_PROGRESS" });
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/changed/);
    expect(auditUpdate).not.toHaveBeenCalled();
  });

  it("neg: a reply to a request resolved meanwhile → 409", async () => {
    db.helpRequest.findUnique.mockResolvedValue(helpRow("IN_PROGRESS"));
    db.helpRequest.updateManyAndReturn.mockResolvedValue([]);
    expect((await patch({ responseText: "Try again" })).status).toBe(409);
    expect(db.helpRequest.updateManyAndReturn.mock.calls[0][0].where).toEqual({ id: "h1", status: "IN_PROGRESS" });
  });
});
