// @featuretrace:rewards — Tutor star and group goal routes: who may give/read, centre isolation, capped XP only when rewards are on.
// Layer: test
// Related: app/api/v1/tutor-stars/route.ts
//          app/api/v1/group-goals/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { awardXP } from "@/lib/gamification-utils";
import { gamificationFor } from "@/lib/gamification-settings";
import { createAuditLog } from "@/lib/audit";
import { GET, POST } from "@/app/api/v1/tutor-stars/route";
import { POST as setGoal } from "@/app/api/v1/group-goals/route";

// AUD-logic-3: the tutor read guard has its own tests (tutor-student-scope.test.ts); here the centre switch is off.
vi.mock("@/lib/tutor-student-access", async (orig) => ({
  ...(await orig<object>()),
  canReadStudent: vi.fn(async () => true),
  studentReadWhere: vi.fn(async (u: { centerId: string }) => ({ role: "STUDENT", centerId: u.centerId })),
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));
vi.mock("@/lib/gamification-utils", () => ({ awardXP: vi.fn(async () => ({})) }));
vi.mock("@/lib/gamification-settings", () => ({ gamificationFor: vi.fn(async () => ({ enabled: true })) }));
vi.mock("@/lib/rewards/load", () => ({ starsForStudent: vi.fn(async () => ({ total: 2, recent: [] })) }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    tutorStar: { create: vi.fn(async ({ data }: { data: { reason: string; note: string | null } }) => ({ id: "st1", reason: data.reason, note: data.note, createdAt: new Date() })) },
    classCohort: { findUnique: vi.fn() },
    groupGoal: { upsert: vi.fn(async () => ({ id: "g1", title: "Master 12 lessons", target: 12, weekStart: new Date() })) },
  },
}));

const m = (f: unknown) => f as Mock;
const as = (role: string, id = "t1", centerId = "c1") => m(auth).mockResolvedValueOnce({ user: { id, role, centerId, name: "Priya" } });
const req = (url: string, body?: unknown) => new NextRequest(`http://x${url}`, body === undefined ? undefined : { method: "POST", body: JSON.stringify(body) });
const student = (over: Record<string, unknown> = {}) => m(prisma.user.findUnique).mockResolvedValueOnce({ id: "s1", role: "STUDENT", centerId: "c1", parentId: "p1", ...over });

beforeEach(() => vi.clearAllMocks());

describe("POST /api/v1/tutor-stars", () => {
  it("a tutor gives a star with a reason: stored, XP capped at one lesson, audited", async () => {
    as("TEACHER");
    student();
    const res = await POST(req("/api/v1/tutor-stars", { studentId: "s1", reason: "GREAT_STRATEGY", note: "Drew a bar model" }));
    expect(res.status).toBe(201);
    expect((await res.json()).label).toBe("Great strategy");
    expect(awardXP).toHaveBeenCalledWith("s1", 50, "Tutor star: Great strategy", "TUTOR_RECOGNITION", undefined, "st1");
    expect(createAuditLog).toHaveBeenCalledWith(expect.objectContaining({ action: "CREATE", resourceType: "TutorStar", centreId: "c1" }));
  });
  it("rewards switched off: the star is still given, no XP", async () => {
    m(gamificationFor).mockResolvedValueOnce({ enabled: false });
    as("TEACHER");
    student();
    expect((await POST(req("/api/v1/tutor-stars", { studentId: "s1", reason: "KEPT_TRYING" }))).status).toBe(201);
    expect(awardXP).not.toHaveBeenCalled();
  });
  it("negative: students, parents and assessors can't give stars; bad reasons and centreId are refused", async () => {
    for (const role of ["STUDENT", "PARENT", "ASSESSOR", "FINANCE_ADMIN"]) {
      as(role);
      expect((await POST(req("/api/v1/tutor-stars", { studentId: "s1", reason: "KEPT_TRYING" }))).status, role).toBe(403);
    }
    as("TEACHER");
    expect((await POST(req("/api/v1/tutor-stars", { studentId: "s1", reason: "SO_SMART" }))).status).toBe(400);
    as("TEACHER");
    expect((await POST(req("/api/v1/tutor-stars", { studentId: "s1", reason: "KEPT_TRYING", centreId: "c2" }))).status).toBe(400);
  });
  it("negative: another centre's student is not found", async () => {
    as("TEACHER");
    student({ centerId: "c2" });
    expect((await POST(req("/api/v1/tutor-stars", { studentId: "s1", reason: "KEPT_TRYING" }))).status).toBe(404);
    expect(prisma.tutorStar.create).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/tutor-stars", () => {
  it("a student reads their own; a parent their child's; centre staff any of theirs", async () => {
    as("STUDENT", "s1");
    student();
    expect((await GET(req("/api/v1/tutor-stars"))).status).toBe(200);
    as("PARENT", "p1");
    student();
    expect((await GET(req("/api/v1/tutor-stars?studentId=s1"))).status).toBe(200);
    as("TEACHER");
    student();
    expect((await GET(req("/api/v1/tutor-stars?studentId=s1"))).status).toBe(200);
  });
  it("negative: another student, someone else's parent, another centre → not found", async () => {
    as("STUDENT", "s2");
    student();
    expect((await GET(req("/api/v1/tutor-stars?studentId=s1"))).status).toBe(404);
    as("PARENT", "p9");
    student();
    expect((await GET(req("/api/v1/tutor-stars?studentId=s1"))).status).toBe(404);
    as("TEACHER", "t1", "c2");
    student();
    expect((await GET(req("/api/v1/tutor-stars?studentId=s1"))).status).toBe(404);
  });
});

describe("POST /api/v1/group-goals", () => {
  it("staff set this week's goal for a class in their centre", async () => {
    as("TEACHER");
    m(prisma.classCohort.findUnique).mockResolvedValueOnce({ id: "k1", centreId: "c1" });
    expect((await setGoal(req("/api/v1/group-goals", { classId: "k1", title: "Master 12 lessons", target: 12 }))).status).toBe(200);
    expect(m(prisma.groupGoal.upsert).mock.calls[0][0].create).toMatchObject({ centreId: "c1", classId: "k1", target: 12 });
  });
  it("negative: students can't; other centres' classes are not found; silly targets are refused", async () => {
    as("STUDENT");
    expect((await setGoal(req("/api/v1/group-goals", { classId: "k1", title: "x", target: 3 }))).status).toBe(403);
    as("TEACHER");
    m(prisma.classCohort.findUnique).mockResolvedValueOnce({ id: "k1", centreId: "c2" });
    expect((await setGoal(req("/api/v1/group-goals", { classId: "k1", title: "x", target: 3 }))).status).toBe(404);
    as("TEACHER");
    expect((await setGoal(req("/api/v1/group-goals", { classId: "k1", title: "x", target: 0 }))).status).toBe(400);
  });
});
