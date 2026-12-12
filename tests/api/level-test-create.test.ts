// @featuretrace:level-test-edit — Add a Level Test: super admin for the platform, centre leaders for their centre (AUD-logic-4).
// Layer: test
// Data flow: mocked prisma → POST /api/v1/promotion-tests → validateLevelTestCreate (centre-scoped)
// Related: lib/academic/level-test-edit.ts
//          app/api/v1/promotion-tests/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate } from "@/lib/audit";
import { validateLevelTestCreate } from "@/lib/academic/level-test-edit";
import { POST } from "@/app/api/v1/promotion-tests/route";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    agePromotionTest: { findFirst: vi.fn(), create: vi.fn() },
    assessmentAge: { findUnique: vi.fn() },
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn() }));

const as = (role: string, centerId: string | null = "c1") =>
  (auth as Mock).mockResolvedValue({ user: { id: "u1", role, centerId, name: "N" } });

const Q = [
  { id: "q1", text: "2+2", type: "NUMERICAL", correctAnswer: "4", marks: 1 },
  { id: "q2", text: "Pick 6", type: "MULTIPLE_CHOICE", options: ["5", "6"], correctAnswer: "6", marks: 2 },
];
const BODY = {
  assessmentAgeId: "age1", subject: "MATHEMATICS", title: "Level Test: Maths", description: "",
  passingScore: 70, excellenceScore: 90, timeLimit: 30, isAutoGraded: true, questions: Q,
};

const post = (body: unknown, query = "") =>
  POST(
    new NextRequest(`http://x/api/v1/promotion-tests${query}`, {
      method: "POST",
      headers: { "x-real-ip": "203.0.113.9" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

beforeEach(() => {
  vi.clearAllMocks();
  (prisma.assessmentAge.findUnique as Mock).mockResolvedValue({ id: "age1" });
  (prisma.agePromotionTest.findFirst as Mock).mockResolvedValue(null);
  (prisma.agePromotionTest.create as Mock).mockImplementation(async ({ data }: { data: object }) => ({ id: "new1", createdAt: "2026-12-12T00:00:00Z", ...data }));
});

describe("validateLevelTestCreate", () => {
  it("accepts a full test and totals the marks", () => {
    const r = validateLevelTestCreate(BODY);
    expect(r).toHaveProperty("data");
    if ("data" in r) expect(r.data).toMatchObject({ assessmentAgeId: "age1", subject: "MATHEMATICS", totalMarks: 3, description: null });
  });
  it("refuses a test with no questions (the old form's bug)", () => {
    const { questions: _q, ...rest } = BODY;
    expect(validateLevelTestCreate(rest)).toHaveProperty("error");
  });
  it("refuses a missing title, level or subject, and an unknown subject", () => {
    expect(validateLevelTestCreate({ ...BODY, title: undefined })).toHaveProperty("error");
    expect(validateLevelTestCreate({ ...BODY, assessmentAgeId: "" })).toHaveProperty("error");
    expect(validateLevelTestCreate({ ...BODY, subject: undefined })).toHaveProperty("error");
    expect(validateLevelTestCreate({ ...BODY, subject: "HISTORY" })).toHaveProperty("error");
  });
  it("refuses a hint, a body naming a centre, and a total that disagrees with the questions", () => {
    expect(validateLevelTestCreate({ ...BODY, questions: [{ ...Q[0], hint: "count" }] })).toHaveProperty("error");
    expect(validateLevelTestCreate({ ...BODY, centreId: "c2" })).toHaveProperty("error");
    expect(validateLevelTestCreate({ ...BODY, totalMarks: 100 })).toHaveProperty("error");
  });
  it("edge: defaults pass 70, excellence 90, time 60; pass mark over the default excellence is refused", () => {
    const { passingScore: _p, excellenceScore: _e, timeLimit: _t, ...rest } = BODY;
    const r = validateLevelTestCreate(rest);
    if (!("data" in r)) throw new Error(r.error);
    expect(r.data).toMatchObject({ passingScore: 70, excellenceScore: 90, timeLimit: 60, isActive: true });
    expect(validateLevelTestCreate({ ...rest, passingScore: 95 })).toHaveProperty("error");
  });
});

describe("POST /api/v1/promotion-tests: negative", () => {
  it("401 without a session", async () => {
    (auth as Mock).mockResolvedValue(null);
    expect((await post(BODY)).status).toBe(401);
  });
  it("403 for a parent, a student and a leader with no centre; nothing written", async () => {
    for (const [role, c] of [["PARENT", "c1"], ["STUDENT", "c1"], ["CENTER_ADMIN", null]] as const) {
      as(role, c);
      expect((await post(BODY)).status).toBe(403);
    }
    expect(prisma.agePromotionTest.create).not.toHaveBeenCalled();
  });
  it("400 with no questions, nothing written", async () => {
    as("CENTER_ADMIN");
    const { questions: _q, ...rest } = BODY;
    const res = await post(rest);
    expect(res.status).toBe(400);
    expect(prisma.agePromotionTest.create).not.toHaveBeenCalled();
  });
  it("400 for a body that isn't JSON or names a centre", async () => {
    as("CENTER_ADMIN");
    expect((await post("{")).status).toBe(400);
    expect((await post({ ...BODY, centreId: "c2" })).status).toBe(400);
    expect(prisma.agePromotionTest.create).not.toHaveBeenCalled();
  });
  it("404 for an unknown level; 409 when the owner already has a test for the subject", async () => {
    as("CENTER_ADMIN");
    (prisma.assessmentAge.findUnique as Mock).mockResolvedValueOnce(null);
    expect((await post(BODY)).status).toBe(404);
    (prisma.agePromotionTest.findFirst as Mock).mockResolvedValueOnce({ id: "t9" });
    expect((await post(BODY)).status).toBe(409);
    expect(prisma.agePromotionTest.findFirst).toHaveBeenLastCalledWith({ where: { assessmentAgeId: "age1", subject: "MATHEMATICS", centreId: "c1" } });
  });
});

describe("POST /api/v1/promotion-tests: positive", () => {
  it("a centre admin makes the centre's test, centre from the session, audited with the IP; answers { data }", async () => {
    as("CENTER_ADMIN");
    const res = await post(BODY);
    expect(res.status).toBe(201);
    const { data } = (await res.json()) as { data: { id: string; centreId: string | null; totalMarks: number } };
    expect(data).toMatchObject({ id: "new1", centreId: "c1", totalMarks: 3 });
    const audit = (auditCreate as Mock).mock.calls[0];
    expect(audit[6]).toBe("c1");
    expect(audit[7]).toBe("203.0.113.9");
    expect(JSON.stringify(audit[5])).not.toContain("Pick 6");
  });
  it("super admin makes the platform test (centre null)", async () => {
    as("SUPER_ADMIN", null);
    await post(BODY);
    expect((prisma.agePromotionTest.create as Mock).mock.calls[0][0].data.centreId).toBeNull();
  });
  it("edge: a paper-marked question with no answer is allowed", async () => {
    as("CENTER_SUPERVISOR");
    const res = await post({ ...BODY, isAutoGraded: false, questions: [{ id: "q1", text: "Write a story", type: "SHORT_ANSWER", correctAnswer: null, marks: 5 }] });
    expect(res.status).toBe(201);
  });
});
