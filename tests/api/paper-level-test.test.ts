// @featuretrace:level-test-integrity — A paper-marked Level Test: the tutor's score is kept, and releasing the mark decides it and promotes on a pass (AUD-logic-2).
// Layer: test
// Data flow: mocked prisma → POST /api/v1/promotion-tests/[id]/attempts (paper score kept, PENDING) → settlePaperAttempt (outcome, promotion, XP, notify) (centre-scoped)
// Related: lib/academic/promotion-attempt.ts
//          lib/academic/promotion-attempt-db.ts
//          lib/marking/load.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { awardXP } from "@/lib/gamification-utils";
import { notify } from "@/lib/notifications-db";
import { outcomeFor } from "@/lib/academic/promotion-attempt";
import { settlePaperAttempt } from "@/lib/academic/promotion-attempt-db";
import { POST } from "@/app/api/v1/promotion-tests/[id]/attempts/route";

const tx = {
  studentAgeAssessment: { updateMany: vi.fn() },
  agePromotionAttempt: { findMany: vi.fn(), create: vi.fn(), updateMany: vi.fn() },
  ageAssessmentHistory: { create: vi.fn() },
};

vi.mock("@/lib/tutor-student-access", async (orig) => ({
  ...(await orig<object>()),
  canReadStudent: vi.fn(async () => true),
  studentReadWhere: vi.fn(async (u: { centerId: string }) => ({ role: "STUDENT", centerId: u.centerId })),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    agePromotionTest: { findUnique: vi.fn() },
    studentAgeAssessment: { findUnique: vi.fn() },
    assessmentAge: { findFirst: vi.fn() },
    agePromotionAttempt: { findUnique: vi.fn(), findFirst: vi.fn() },
    user: { count: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/gamification-utils", () => ({ awardXP: vi.fn() }));
vi.mock("@/lib/notifications-db", () => ({ notify: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn() }));
vi.mock("@/lib/academic/curriculum", () => ({ isEffectiveForCentre: vi.fn().mockResolvedValue(true) }));

const AGE1 = { id: "age1", ageYear: 8, ageMonth: 1, displayLabel: "8.01" };
const TEST = {
  id: "t1", isActive: true, isAutoGraded: false, questions: [{ id: "q1", text: "Write a story", type: "LONG_ANSWER", marks: 20 }],
  totalMarks: 20, passingScore: 70, excellenceScore: 95, assessmentAgeId: "age1", subject: "ENGLISH", centreId: null, assessmentAge: AGE1,
};
const PLACEMENT = { id: "p1", studentId: "s1", currentAgeId: "age1", subject: "ENGLISH", centreId: "c1", status: "ACTIVE", readyForPromotion: true, currentAge: AGE1 };
const ATTEMPT = {
  id: "a1", studentId: "s1", placementId: "p1", centreId: "c1", gradedAt: null,
  promotionTest: { totalMarks: 20, passingScore: 70, excellenceScore: 95, assessmentAgeId: "age1" },
  placement: { subject: "ENGLISH", currentAgeId: "age1", readyForPromotion: true, currentAge: AGE1 },
};

beforeEach(() => {
  vi.clearAllMocks();
  (auth as Mock).mockResolvedValue({ user: { id: "tut", role: "TEACHER", centerId: "c1", name: "T" } });
  (prisma.agePromotionTest.findUnique as Mock).mockResolvedValue(TEST);
  (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValue(PLACEMENT);
  (prisma.assessmentAge.findFirst as Mock).mockResolvedValue({ id: "age2", ageYear: 8, ageMonth: 2, displayLabel: "8.02" });
  (prisma.agePromotionAttempt.findFirst as Mock).mockResolvedValue(ATTEMPT);
  (prisma.agePromotionAttempt.findUnique as Mock).mockImplementation(async () => ({ id: "a1", outcome: "PENDING" }));
  (prisma.$transaction as Mock).mockImplementation(async (cb: (t: typeof tx) => unknown) => cb(tx));
  tx.studentAgeAssessment.updateMany.mockResolvedValue({ count: 1 });
  tx.agePromotionAttempt.findMany.mockResolvedValue([]);
  tx.agePromotionAttempt.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "a1", ...data }));
  tx.agePromotionAttempt.updateMany.mockResolvedValue({ count: 1 });
  (prisma.user.count as Mock).mockResolvedValue(1); // the centre has an assessor
});

describe("outcomeFor", () => {
  const t = { passingScore: 70, excellenceScore: 95 };
  it("fails under the pass mark", () => expect(outcomeFor(69.9, t)).toBe("FAILED"));
  it("passes exactly at the pass mark (edge)", () => expect(outcomeFor(70, t)).toBe("PROMOTED"));
  it("skips a level at the excellence mark", () => expect(outcomeFor(95, t)).toBe("LEVEL_SKIPPED"));
});

describe("POST attempts, paper-marked test", () => {
  const post = (body: unknown) =>
    POST(new NextRequest("http://x/api/v1/promotion-tests/t1/attempts", { method: "POST", body: JSON.stringify(body) }), { params: Promise.resolve({ id: "t1" }) });
  const base = { placementId: "p1", studentId: "s1", answers: [{ questionId: "q1", answer: "" }] };

  it("with an assessor: keeps the tutor's paper score on the attempt waiting for marking; nobody moves yet", async () => {
    const res = await post({ ...base, percentageScore: 75 });
    expect(res.status).toBe(201);
    const data = tx.agePromotionAttempt.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ outcome: "PENDING", percentageScore: 75, score: 15 });
    expect(data.gradedAt).toBeUndefined();
    expect(tx.ageAssessmentHistory.create).not.toHaveBeenCalled();
    expect(awardXP).not.toHaveBeenCalled();
  });

  it("without an assessor the tutor marks Level Tests: their paper score decides it and a pass promotes", async () => {
    (prisma.user.count as Mock).mockResolvedValue(0);
    expect((await post({ ...base, percentageScore: 75 })).status).toBe(201);
    const data = tx.agePromotionAttempt.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ outcome: "PROMOTED", percentageScore: 75, score: 15, promotedToAgeId: "age2", gradedById: "tut" });
    expect(data.gradedAt).toBeInstanceOf(Date);
    expect(tx.ageAssessmentHistory.create).toHaveBeenCalledWith({ data: expect.objectContaining({ changeType: "PROMOTED", toAgeId: "age2" }) });
    expect(awardXP).toHaveBeenCalledWith("s1", expect.any(Number), expect.any(String), "PROMOTION_PASSED", tx, "a1");
    expect(notify).toHaveBeenCalledWith("ASSESSMENT_PROMOTED", "s1", { subject: "ENGLISH", fromLevel: "8.01", toLevel: "8.02" });
  });

  it("a centre leader's paper score decides it even with an assessor (leaders may mark anything); a fail moves nobody", async () => {
    (auth as Mock).mockResolvedValue({ user: { id: "lead", role: "CENTER_ADMIN", centerId: "c1", name: "L" } });
    expect((await post({ ...base, percentageScore: 40 })).status).toBe(201);
    expect(tx.agePromotionAttempt.create.mock.calls[0][0].data).toMatchObject({ outcome: "FAILED", percentageScore: 40 });
    expect(tx.ageAssessmentHistory.create).not.toHaveBeenCalled();
    expect(awardXP).not.toHaveBeenCalled();
  });

  it("refuses a paper score outside 0–100 and writes nothing", async () => {
    expect((await post({ ...base, percentageScore: 150 })).status).toBe(400);
    expect((await post({ ...base, percentageScore: "lots" })).status).toBe(400);
    expect(tx.agePromotionAttempt.create).not.toHaveBeenCalled();
  });

  it("without a paper score the attempt waits for marking with no score", async () => {
    expect((await post(base)).status).toBe(201);
    expect(tx.agePromotionAttempt.create.mock.calls[0][0].data.score).toBeUndefined();
  });
});

describe("settlePaperAttempt (releasing the mark)", () => {
  const settle = (total: number, max: number) =>
    settlePaperAttempt({ attemptId: "a1", centreId: "c1", markerId: "ass", total, max, feedback: "Good work" });

  it("a pass sets score and outcome, moves the student up, pays XP and tells them", async () => {
    const out = await settle(16, 20);
    expect(out).toEqual({ outcome: "PROMOTED", percentageScore: 80, promotedToAgeId: "age2" });
    expect(tx.studentAgeAssessment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "p1", readyForPromotion: true, currentAgeId: "age1" }, data: expect.objectContaining({ currentAgeId: "age2" }) }),
    );
    expect(tx.agePromotionAttempt.updateMany).toHaveBeenCalledWith({
      where: { id: "a1", gradedAt: null },
      data: expect.objectContaining({ score: 16, percentageScore: 80, outcome: "PROMOTED", promotedToAgeId: "age2", feedback: "Good work", gradedById: "ass" }),
    });
    expect(tx.ageAssessmentHistory.create).toHaveBeenCalledWith({ data: expect.objectContaining({ changeType: "PROMOTED", fromAgeId: "age1", toAgeId: "age2", changedById: "ass" }) });
    expect(awardXP).toHaveBeenCalledWith("s1", expect.any(Number), expect.any(String), "PROMOTION_PASSED", tx, "a1");
    expect(notify).toHaveBeenCalledWith("ASSESSMENT_PROMOTED", "s1", { subject: "ENGLISH", fromLevel: "8.01", toLevel: "8.02" });
  });

  it("a rubric mark scales to the test's marks (12 of 16 = 75%, 15 of 20)", async () => {
    await settle(12, 16);
    expect(tx.agePromotionAttempt.updateMany.mock.calls[0][0].data).toMatchObject({ score: 15, percentageScore: 75 });
  });

  it("a fail records FAILED and moves nobody", async () => {
    const out = await settle(10, 20);
    expect(out?.outcome).toBe("FAILED");
    expect(tx.studentAgeAssessment.updateMany).not.toHaveBeenCalled();
    expect(awardXP).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
    expect(tx.agePromotionAttempt.updateMany.mock.calls[0][0].data).toMatchObject({ outcome: "FAILED", promotedToAgeId: null });
  });

  it("an attempt already decided (or another centre's) is left alone", async () => {
    (prisma.agePromotionAttempt.findFirst as Mock).mockResolvedValue(null);
    expect(await settle(16, 20)).toBeNull();
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.agePromotionAttempt.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "a1", centreId: "c1", gradedAt: null } }));
  });

  it("a mark outside 0..max decides nothing", async () => {
    expect(await settle(21, 20)).toBeNull();
    expect(await settle(-1, 20)).toBeNull();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("a concurrent release rolls the promotion back: nothing paid or told twice", async () => {
    tx.agePromotionAttempt.updateMany.mockResolvedValue({ count: 0 });
    expect(await settle(16, 20)).toBeNull();
    expect(notify).not.toHaveBeenCalled();
  });

  it("edge: the student has moved level since the test: the pass is recorded, nobody moves", async () => {
    tx.studentAgeAssessment.updateMany.mockResolvedValue({ count: 0 });
    const out = await settle(16, 20);
    expect(out).toEqual({ outcome: "PROMOTED", percentageScore: 80, promotedToAgeId: null });
    expect(tx.ageAssessmentHistory.create).not.toHaveBeenCalled();
    expect(awardXP).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });
});
