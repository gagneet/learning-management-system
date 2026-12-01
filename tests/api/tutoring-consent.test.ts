// @featuretrace:tutoring-consent — TC-9: parents' consent decides recording and paper-work photos; every change is audited.
// Layer: test
// Data flow: tests → lib/tutoring/consent.ts, /api/v1/consents, video create/token gate, paper-work upload gate (centre-scoped)
// Related: lib/tutoring/consent.ts
//          app/api/v1/consents/route.ts
//          app/api/sessions/[id]/video/create/route.ts
//          app/api/academic/paper-work/route.ts
import { NextRequest } from "next/server";

jest.mock("@/lib/auth", () => ({ auth: jest.fn() }));
jest.mock("@/lib/audit", () => ({ createAuditLog: jest.fn(), auditCreate: jest.fn(), auditUpdate: jest.fn(), auditDelete: jest.fn() }));
jest.mock("@/lib/video-service", () => ({
  videoService: { createRoom: jest.fn(), generateToken: jest.fn() },
}));
jest.mock("@/lib/prisma", () => {
  const m = () => ({
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    createMany: jest.fn(),
  });
  const client = { guardianConsent: m(), user: m(), session: m(), studentSessionEnrollment: m(), $transaction: jest.fn() };
  client.$transaction.mockImplementation((fn: (tx: typeof client) => unknown) => fn(client));
  return { prisma: client };
});

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { videoService } from "@/lib/video-service";
import { CONSENT_POLICY_VERSION, activeConsentWhere, studentsWithoutConsent, recordingBlockers } from "@/lib/tutoring/consent";
import { GET as listConsents, POST as setConsent } from "@/app/api/v1/consents/route";
import { POST as createRoom } from "@/app/api/sessions/[id]/video/create/route";

type M = Record<"findUnique" | "findFirst" | "findMany" | "create" | "update" | "updateMany" | "createMany", jest.Mock>;
const db = prisma as unknown as Record<"guardianConsent" | "user" | "session" | "studentSessionEnrollment", M>;
const as = (role: string, id: string, centerId = "c1") => (auth as jest.Mock).mockResolvedValue({ user: { id, role, centerId, name: "U" } });
const post = (body: object) => setConsent(new NextRequest("http://x/api/v1/consents", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  jest.clearAllMocks();
  db.user.findUnique.mockResolvedValue({ id: "s1", name: "Sam", role: "STUDENT", parentId: "p1", centerId: "c1" });
  db.guardianConsent.findMany.mockResolvedValue([]);
  db.guardianConsent.create.mockImplementation(({ data }) => Promise.resolve({ id: "gc1", ...data }));
  db.guardianConsent.updateMany.mockResolvedValue({ count: 1 });
});

describe("consent rules", () => {
  it("only a granted, not withdrawn consent on the current policy counts", () => {
    expect(activeConsentWhere("RECORDING")).toEqual({ kind: "RECORDING", granted: true, withdrawnAt: null, policyVersion: CONSENT_POLICY_VERSION });
  });

  it("lists the students who have no active consent", async () => {
    db.guardianConsent.findMany.mockResolvedValue([{ studentId: "s1" }]);
    expect(await studentsWithoutConsent(prisma, ["s1", "s2", "s3"], "WORK_PHOTOS")).toEqual(["s2", "s3"]);
    expect(db.guardianConsent.findMany.mock.calls[0][0].where).toEqual({ studentId: { in: ["s1", "s2", "s3"] }, ...activeConsentWhere("WORK_PHOTOS") });
    expect(await studentsWithoutConsent(prisma, [], "WORK_PHOTOS")).toEqual([]);
  });

  it("names every enrolled student who blocks a recording", async () => {
    db.guardianConsent.findMany.mockResolvedValue([{ studentId: "s1" }]);
    const blockers = await recordingBlockers(prisma, [
      { student: { id: "s1", name: "Sam" } },
      { student: { id: "s2", name: "Ana" } },
    ]);
    expect(blockers).toEqual([{ id: "s2", name: "Ana" }]);
  });
});

describe("POST /api/v1/consents", () => {
  it("lets a parent grant consent for their own child, on the current policy, and audits it", async () => {
    as("PARENT", "p1");
    const res = await post({ studentId: "s1", kind: "RECORDING", granted: true });
    expect(res.status).toBe(201);
    expect(db.guardianConsent.create.mock.calls[0][0].data).toEqual({
      centreId: "c1",
      studentId: "s1",
      guardianId: "p1",
      kind: "RECORDING",
      granted: true,
      policyVersion: CONSENT_POLICY_VERSION,
      recordedById: null,
    });
    expect(createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "CREATE", resourceType: "GuardianConsent", centreId: "c1", afterState: expect.objectContaining({ guardianId: "p1" }) }),
    );
  });

  it("withdrawing closes the active consent and keeps a record of the withdrawal", async () => {
    as("PARENT", "p1");
    db.guardianConsent.findMany.mockResolvedValue([{ id: "old", granted: true }]);
    const res = await post({ studentId: "s1", kind: "WORK_PHOTOS", granted: false });
    expect(res.status).toBe(201);
    expect(db.guardianConsent.updateMany.mock.calls[0][0]).toMatchObject({
      where: { studentId: "s1", ...activeConsentWhere("WORK_PHOTOS") },
      data: { withdrawnAt: expect.any(Date) },
    });
    expect(db.guardianConsent.create.mock.calls[0][0].data).toMatchObject({ granted: false, kind: "WORK_PHOTOS" });
    expect(createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UPDATE", beforeState: { granted: true }, afterState: expect.objectContaining({ granted: false }) }),
    );
  });

  it("lets centre staff enter a signed paper form for the child's parent", async () => {
    as("CENTER_ADMIN", "a1");
    expect((await post({ studentId: "s1", kind: "RECORDING", granted: true })).status).toBe(201);
    expect(db.guardianConsent.create.mock.calls[0][0].data).toMatchObject({ guardianId: "p1", recordedById: "a1" });
  });

  it("refuses other parents, other centres, students, children without a parent, bad kinds and centreId in the body", async () => {
    as("PARENT", "p2");
    expect((await post({ studentId: "s1", kind: "RECORDING", granted: true })).status).toBe(404);
    as("CENTER_ADMIN", "a9", "c2");
    expect((await post({ studentId: "s1", kind: "RECORDING", granted: true })).status).toBe(404);
    as("STUDENT", "s1");
    expect((await post({ studentId: "s1", kind: "RECORDING", granted: true })).status).toBe(403);
    as("CENTER_ADMIN", "a1");
    db.user.findUnique.mockResolvedValueOnce({ id: "s1", name: "Sam", role: "STUDENT", parentId: null, centerId: "c1" });
    expect((await post({ studentId: "s1", kind: "RECORDING", granted: true })).status).toBe(409);
    expect((await post({ studentId: "s1", kind: "SELFIES", granted: true })).status).toBe(400);
    expect((await post({ studentId: "s1", kind: "RECORDING", granted: "yes" })).status).toBe(400);
    expect((await post({ studentId: "s1", kind: "RECORDING", granted: true, centreId: "c2" })).status).toBe(400);
    expect(db.guardianConsent.create).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/consents", () => {
  it("shows a parent the current state for each of their children", async () => {
    as("PARENT", "p1");
    db.user.findMany.mockResolvedValue([{ id: "s1", name: "Sam" }]);
    db.guardianConsent.findMany.mockResolvedValue([{ studentId: "s1", kind: "RECORDING", recordedAt: new Date("2026-12-01T00:00:00Z") }]);
    const res = await listConsents(new NextRequest("http://x/api/v1/consents"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      policyVersion: CONSENT_POLICY_VERSION,
      children: [{ id: "s1", name: "Sam", RECORDING: true, WORK_PHOTOS: false }],
    });
    expect(db.user.findMany.mock.calls[0][0].where).toEqual({ parentId: "p1", role: "STUDENT" });
  });
});

describe("recording gate on video rooms", () => {
  const ctx = { params: Promise.resolve({ id: "sess1" }) };
  const req = (body: object) => new NextRequest("http://x", { method: "POST", body: JSON.stringify(body) });
  beforeEach(() => {
    db.session.findUnique.mockResolvedValue({
      id: "sess1",
      tutorId: "t1",
      videoRoomId: null,
      endTime: null,
      tutor: { id: "t1", name: "T" },
      studentEnrollments: [{ student: { id: "s1", name: "Sam" } }, { student: { id: "s2", name: "Ana" } }],
    });
    db.session.update.mockResolvedValue({ id: "sess1", videoRoomId: "r", videoRoomUrl: "u" });
    (videoService.createRoom as jest.Mock).mockResolvedValue({ name: "r", url: "u" });
    db.guardianConsent.findMany.mockResolvedValue([{ studentId: "s1" }]);
  });

  it("refuses to start a recorded room and names who lacks consent", async () => {
    as("TEACHER", "t1");
    const res = await createRoom(req({ enableRecording: true }), ctx);
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ missingConsent: [{ id: "s2", name: "Ana" }] });
    expect(videoService.createRoom).not.toHaveBeenCalled();
  });

  it("by default creates the room with recording switched off and says why", async () => {
    as("TEACHER", "t1");
    const res = await createRoom(req({}), ctx);
    expect(res.status).toBe(200);
    expect((videoService.createRoom as jest.Mock).mock.calls[0][0]).toMatchObject({ enableRecording: false });
    expect(await res.json()).toMatchObject({ recording: { enabled: false, missingConsent: [{ id: "s2", name: "Ana" }] } });
  });

  it("records when every student has consent", async () => {
    as("TEACHER", "t1");
    db.guardianConsent.findMany.mockResolvedValue([{ studentId: "s1" }, { studentId: "s2" }]);
    expect((await createRoom(req({ enableRecording: true }), ctx)).status).toBe(200);
    expect((videoService.createRoom as jest.Mock).mock.calls[0][0]).toMatchObject({ enableRecording: true });
  });
});
