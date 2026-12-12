// @featuretrace:tutoring-consent — TC-9: parents' consent decides recording and paper-work photos; every change is audited.
// Layer: test
// Data flow: tests → lib/tutoring/consent.ts, /api/v1/consents, video page gate, paper-work upload gate (centre-scoped)
// Related: lib/tutoring/consent.ts
//          app/api/v1/consents/route.ts
//          app/dashboard/tutor/sessions/[id]/video/page.tsx
//          app/api/academic/paper-work/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(), auditCreate: vi.fn(), auditUpdate: vi.fn(), auditDelete: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const m = () => ({
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    createMany: vi.fn(),
  });
  const client = { guardianConsent: m(), user: m(), session: m(), studentSessionEnrollment: m(), $transaction: vi.fn() };
  client.$transaction.mockImplementation((fn: (tx: typeof client) => unknown) => fn(client));
  return { prisma: client };
});

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { CONSENT_POLICY_VERSION, activeConsentWhere, studentsWithoutConsent, recordingBlockers } from "@/lib/tutoring/consent";
import { GET as listConsents, POST as setConsent } from "@/app/api/v1/consents/route";

type M = Record<"findUnique" | "findFirst" | "findMany" | "create" | "update" | "updateMany" | "createMany", Mock>;
const db = prisma as unknown as Record<"guardianConsent" | "user" | "session" | "studentSessionEnrollment", M>;
const as = (role: string, id: string, centerId = "c1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId, name: "U" } });
const post = (body: object) => setConsent(new NextRequest("http://x/api/v1/consents", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  vi.clearAllMocks();
  // Sam (s1, c1, child of p1) when studentReadWhere lets the user see him.
  db.user.findFirst.mockImplementation(async ({ where }: { where: { AND: [{ parentId?: string; centerId?: string }] } }) => {
    const [scope] = where.AND;
    const sees = (scope.parentId === undefined || scope.parentId === "p1") && (scope.centerId === undefined || scope.centerId === "c1");
    return sees ? { id: "s1", name: "Sam", parentId: "p1", centerId: "c1" } : null;
  });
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
    db.user.findFirst.mockResolvedValueOnce({ id: "s1", name: "Sam", parentId: null, centerId: "c1" });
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

describe("recording gate on the video page (the only place rooms and tokens are made)", () => {
  it("every room and token takes its recording switch from recordingBlockers", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(`${__dirname}/../../app/dashboard/tutor/sessions/[id]/video/page.tsx`, "utf8");
    expect(src).toMatch(/const canRecord = isTutor && missingConsent\.length === 0;/);
    expect(src).toMatch(/missingConsent = isTutor \? await recordingBlockers\(/);
    const switches = [...src.matchAll(/enableRecording:\s*([^,\n}]+)/g)].map((m) => m[1].trim());
    expect(switches.length).toBeGreaterThan(0);
    expect(new Set(switches)).toEqual(new Set(["canRecord"]));
  });
});
