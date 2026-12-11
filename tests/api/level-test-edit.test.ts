// @featuretrace:level-test-edit — Edit a Level Test: super admin for the platform test, centre leaders for their centre's copy.
// Layer: test
// Data flow: mocked prisma → PATCH /api/v1/promotion-tests/[id] → validateLevelTestEdit (centre-scoped)
// Related: lib/academic/level-test-edit.ts
//          app/api/v1/promotion-tests/[id]/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate, auditUpdate } from "@/lib/audit";
import { questionsError, validateLevelTestEdit } from "@/lib/academic/level-test-edit";
import { PATCH } from "@/app/api/v1/promotion-tests/[id]/route";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    agePromotionTest: { findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn(), create: vi.fn() },
    agePromotionAttempt: { count: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));

const as = (role: string, centerId: string | null = "c1") =>
  (auth as Mock).mockResolvedValue({ user: { id: "u1", role, centerId, name: "N" } });

const Q = [
  { id: "q1", text: "2+2", type: "NUMERICAL", correctAnswer: "4", marks: 1, stepCode: "MA3-1" },
  { id: "q2", text: "Pick 6", type: "MULTIPLE_CHOICE", options: ["5", "6"], correctAnswer: "6", marks: 2 },
];
const PLATFORM = {
  id: "t1", centreId: null, assessmentAgeId: "age1", subject: "MATHEMATICS", title: "Level Test: Mathematics, Year 3",
  description: null, questions: Q, totalMarks: 3, passingScore: 70, excellenceScore: 90, timeLimit: 20,
  isAutoGraded: true, isActive: true,
};
const CENTRE = { ...PLATFORM, id: "t2", centreId: "c1" };

const patch = (body: unknown, id = "t1") =>
  PATCH(
    new NextRequest(`http://x/api/v1/promotion-tests/${id}`, {
      method: "PATCH",
      headers: { "x-real-ip": "203.0.113.9" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  );

beforeEach(() => {
  vi.clearAllMocks();
  (prisma.agePromotionTest.findUnique as Mock).mockImplementation(async ({ where }: { where: { id: string } }) =>
    ({ t1: PLATFORM, t2: CENTRE, t3: { ...CENTRE, id: "t3", centreId: "c2" } })[where.id] ?? null);
  (prisma.agePromotionTest.findFirst as Mock).mockResolvedValue(null);
  (prisma.agePromotionTest.update as Mock).mockImplementation(async ({ where, data }: { where: { id: string }; data: object }) => ({ id: where.id, ...data }));
  (prisma.agePromotionTest.create as Mock).mockImplementation(async ({ data }: { data: object }) => ({ id: "copy1", ...data }));
  (prisma.agePromotionAttempt.count as Mock).mockResolvedValue(0);
});

const noWrites = () => {
  expect(prisma.agePromotionTest.update).not.toHaveBeenCalled();
  expect(prisma.agePromotionTest.create).not.toHaveBeenCalled();
};

describe("questionsError", () => {
  it("accepts well-formed questions", () => expect(questionsError(Q)).toBeNull());
  it("refuses an empty list", () => expect(questionsError([])).toMatch(/at least one/));
  it("refuses a hint or an explanation", () => {
    expect(questionsError([{ ...Q[0], hint: "count" }])).toMatch(/hint/);
    expect(questionsError([{ ...Q[0], explanation: "because" }])).toMatch(/explanation/);
  });
  it("refuses a duplicate id, missing text, bad marks", () => {
    expect(questionsError([Q[0], Q[0]])).toMatch(/Two questions/);
    expect(questionsError([{ ...Q[0], text: " " }])).toMatch(/text/);
    expect(questionsError([{ ...Q[0], marks: 0 }])).toMatch(/marks/);
  });
  it("refuses a multiple-choice answer that isn't an option", () =>
    expect(questionsError([{ ...Q[1], correctAnswer: "7" }])).toMatch(/one of its options/));
  it("checks a number answer against the options as text", () => {
    expect(questionsError([{ ...Q[1], correctAnswer: 7 }])).toMatch(/one of its options/);
    expect(questionsError([{ ...Q[1], correctAnswer: 6 }])).toBeNull();
  });
  it("edge: a paper-marked question may have no answer", () =>
    expect(questionsError([{ id: "q1", text: "Explain", type: "SHORT_ANSWER", correctAnswer: null }])).toBeNull());
});

describe("validateLevelTestEdit", () => {
  const cur = { passingScore: 70, excellenceScore: 90, questions: Q };
  it("recomputes total marks from the questions", () =>
    expect(validateLevelTestEdit({ questions: Q }, cur)).toEqual({ data: { questions: Q, totalMarks: 3 } }));
  it("refuses total marks that don't match the questions", () =>
    expect(validateLevelTestEdit({ totalMarks: 50 }, cur)).toHaveProperty("error"));
  it("edge: pass mark bounds 1 and 100", () => {
    expect(validateLevelTestEdit({ passingScore: 1, excellenceScore: 1 }, cur)).toHaveProperty("data");
    expect(validateLevelTestEdit({ passingScore: 100, excellenceScore: 100 }, cur)).toHaveProperty("data");
    expect(validateLevelTestEdit({ passingScore: 0 }, cur)).toHaveProperty("error");
    expect(validateLevelTestEdit({ passingScore: 101 }, cur)).toHaveProperty("error");
    expect(validateLevelTestEdit({ passingScore: 70.5 }, cur)).toHaveProperty("error");
  });
  it("edge: a pass mark over the current excellence mark is refused", () =>
    expect(validateLevelTestEdit({ passingScore: 95 }, cur)).toEqual({ error: "The excellence mark can't be under the pass mark." }));
  it("refuses a bad time limit and a non-boolean flag", () => {
    expect(validateLevelTestEdit({ timeLimit: 0 }, cur)).toHaveProperty("error");
    expect(validateLevelTestEdit({ timeLimit: 301 }, cur)).toHaveProperty("error");
    expect(validateLevelTestEdit({ isActive: "yes" }, cur)).toHaveProperty("error");
  });
  it("refuses keys it doesn't edit (centre, level, subject)", () => {
    expect(validateLevelTestEdit({ centreId: "c2" }, cur)).toHaveProperty("error");
    expect(validateLevelTestEdit({ subject: "ENGLISH" }, cur)).toHaveProperty("error");
  });
  it("refuses an empty edit", () => expect(validateLevelTestEdit({}, cur)).toEqual({ error: "Nothing to change." }));
});

describe("PATCH /api/v1/promotion-tests/[id]: negative", () => {
  it("401 without a session", async () => {
    (auth as Mock).mockResolvedValue(null);
    expect((await patch({ title: "x" })).status).toBe(401);
  });

  it.each(["PARENT", "STUDENT", "FINANCE_ADMIN", "ASSESSOR"])("403 for %s", async (role) => {
    as(role);
    expect((await patch({ title: "x" })).status).toBe(403);
    noWrites();
  });

  it("404 for another centre's test, nothing written", async () => {
    as("CENTER_ADMIN");
    expect((await patch({ title: "x" }, "t3")).status).toBe(404);
    noWrites();
  });

  it("400 for a question with a hint, nothing written", async () => {
    as("SUPER_ADMIN");
    const res = await patch({ questions: [{ ...Q[0], hint: "count on" }] });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/hint/);
    noWrites();
  });

  it("400 when the body names a centre", async () => {
    as("CENTER_ADMIN");
    expect((await patch({ title: "x", centreId: "c2" }, "t2")).status).toBe(400);
    noWrites();
  });

  it("400 for a body that isn't JSON", async () => {
    as("SUPER_ADMIN");
    expect((await patch("{nope")).status).toBe(400);
  });

  it("409 when the questions change while an attempt waits to be marked", async () => {
    as("CENTER_ADMIN");
    (prisma.agePromotionAttempt.count as Mock).mockResolvedValue(1);
    const res = await patch({ passingScore: 60 }, "t2");
    expect(res.status).toBe(409);
    expect(prisma.agePromotionAttempt.count).toHaveBeenCalledWith({ where: { promotionTestId: "t2", outcome: "PENDING", gradedAt: null } });
    noWrites();
  });

  it("409 when a leader edits the platform test but the centre already has an active copy", async () => {
    as("CENTER_ADMIN");
    (prisma.agePromotionTest.findFirst as Mock).mockResolvedValue(CENTRE);
    const res = await patch({ title: "x" });
    expect(res.status).toBe(409);
    expect((await res.json()).copyId).toBe("t2");
    noWrites();
  });

  it("edge: 409 when bringing back a switched-off copy that has an attempt waiting", async () => {
    as("CENTER_ADMIN");
    (prisma.agePromotionTest.findFirst as Mock).mockResolvedValue({ ...CENTRE, isActive: false });
    (prisma.agePromotionAttempt.count as Mock).mockResolvedValue(1);
    expect((await patch({ title: "x" })).status).toBe(409);
    noWrites();
  });

  it("400 when a leader tries to switch off the platform test", async () => {
    as("CENTER_ADMIN");
    expect((await patch({ isActive: false })).status).toBe(400);
    noWrites();
  });

  it("403 for a leader with no centre", async () => {
    as("CENTER_ADMIN", null);
    expect((await patch({ title: "x" })).status).toBe(403);
    noWrites();
  });
});

describe("PATCH /api/v1/promotion-tests/[id]: positive", () => {
  it("super admin edits the platform test in place, audited with the client IP", async () => {
    as("SUPER_ADMIN", null);
    const res = await patch({ passingScore: 75, timeLimit: 25 });
    expect(res.status).toBe(200);
    expect(prisma.agePromotionTest.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "t1" }, data: { passingScore: 75, timeLimit: 25 } }));
    expect(auditUpdate).toHaveBeenCalledWith("u1", "N", "SUPER_ADMIN", "AgePromotionTest", "t1",
      { passingScore: 70, timeLimit: 20 }, { passingScore: 75, timeLimit: 25, questionsChanged: false }, "PLATFORM", "203.0.113.9");
  });

  it("a centre admin editing the platform test makes the centre's copy (centre from the session), platform untouched", async () => {
    as("CENTER_ADMIN");
    const res = await patch({ title: "Our Year 3 test", passingScore: 80 });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.copiedFrom).toBe("t1");
    expect(prisma.agePromotionTest.update).not.toHaveBeenCalled();
    const { data } = (prisma.agePromotionTest.create as Mock).mock.calls[0][0];
    expect(data).toMatchObject({
      centreId: "c1", assessmentAgeId: "age1", subject: "MATHEMATICS", title: "Our Year 3 test", passingScore: 80,
      excellenceScore: 90, questions: Q, totalMarks: 3, timeLimit: 20, isActive: true,
    });
    expect(auditCreate).toHaveBeenCalledWith("u1", "N", "CENTER_ADMIN", "AgePromotionTest", "copy1",
      expect.objectContaining({ copiedFrom: "t1", centreId: "c1" }), "c1", "203.0.113.9");
  });

  it("a supervisor's edit of the platform test brings back the centre's switched-off copy", async () => {
    as("CENTER_SUPERVISOR");
    (prisma.agePromotionTest.findFirst as Mock).mockResolvedValue({ ...CENTRE, isActive: false });
    const res = await patch({ timeLimit: 30 });
    expect(res.status).toBe(200);
    expect(prisma.agePromotionTest.create).not.toHaveBeenCalled();
    expect(prisma.agePromotionTest.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "t2" }, data: expect.objectContaining({ timeLimit: 30, isActive: true, title: PLATFORM.title }),
    }));
  });

  it("a centre admin edits the centre's own test in place", async () => {
    as("CENTER_ADMIN");
    const res = await patch({ questions: Q.slice(0, 1) }, "t2");
    expect(res.status).toBe(200);
    expect(prisma.agePromotionTest.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "t2" }, data: { questions: Q.slice(0, 1), totalMarks: 1 } }));
    const after = (auditUpdate as Mock).mock.calls[0][6];
    expect(after).toEqual({ totalMarks: 1, questionsChanged: true }); // the answer key is never logged
  });

  it("recorded attempts are never touched; a title edit goes through even with an attempt waiting", async () => {
    as("SUPER_ADMIN");
    (prisma.agePromotionAttempt.count as Mock).mockResolvedValue(2);
    expect((await patch({ title: "Renamed" })).status).toBe(200);
    expect(prisma.agePromotionAttempt.update).not.toHaveBeenCalled();
    expect(prisma.agePromotionAttempt.updateMany).not.toHaveBeenCalled();
  });
});
