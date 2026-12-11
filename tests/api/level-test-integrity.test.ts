// @featuretrace:level-test-integrity — Level Test attempts: staff submit only, no per-question right/wrong for families, one attempt at a time, cooldown after a fail.
// Layer: test
// Data flow: mocked prisma → POST/GET /api/v1/promotion-tests/[id]/attempts, GET /api/v1/promotion-tests/[id] (centre-scoped)
// Related: lib/academic/promotion-attempt.ts
//          app/api/v1/promotion-tests/[id]/attempts/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { awardXP } from "@/lib/gamification-utils";
import { notify } from "@/lib/notifications-db";
import { PROMOTION_RETRY_COOLDOWN_HOURS, publicAttempt, retryBlock } from "@/lib/academic/promotion-attempt";
import { GET as getAttempts, POST } from "@/app/api/v1/promotion-tests/[id]/attempts/route";
import { GET as getTest } from "@/app/api/v1/promotion-tests/[id]/route";

const tx = {
  studentAgeAssessment: { updateMany: vi.fn() },
  agePromotionAttempt: { findMany: vi.fn(), create: vi.fn() },
  ageAssessmentHistory: { create: vi.fn() },
};

// AUD-logic-3: the tutor read guard has its own tests (tutor-student-scope.test.ts); here the centre switch is off.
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
    agePromotionAttempt: { create: vi.fn(), findUnique: vi.fn(), findMany: vi.fn() },
    user: { findMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/gamification-utils", () => ({ awardXP: vi.fn() }));
vi.mock("@/lib/notifications-db", () => ({ notify: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn() }));
vi.mock("@/lib/academic/curriculum", () => ({ isEffectiveForCentre: vi.fn().mockResolvedValue(true) }));

const as = (role: string, id = "u1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId: "c1", name: "N" } });

const QUESTIONS = [
  { id: "q1", text: "2+2", type: "NUMERICAL", correctAnswer: "4", marks: 1, hint: "count", explanation: "2 and 2 make 4" },
  { id: "q2", text: "3+3", type: "NUMERICAL", correctAnswer: "6", marks: 1 },
];
const TEST = {
  id: "t1", isActive: true, isAutoGraded: true, questions: QUESTIONS, totalMarks: 2, passingScore: 50, excellenceScore: 100,
  assessmentAgeId: "age1", subject: "MATHEMATICS", centreId: null,
  assessmentAge: { id: "age1", ageYear: 8, ageMonth: 1, displayLabel: "8.01" },
};
const PLACEMENT = {
  id: "p1", studentId: "s1", currentAgeId: "age1", subject: "MATHEMATICS", centreId: "c1", status: "ACTIVE", readyForPromotion: true,
  currentAge: { id: "age1", ageYear: 8, ageMonth: 1, displayLabel: "8.01" },
};
const post = (body: unknown) =>
  POST(new NextRequest("http://x/api/v1/promotion-tests/t1/attempts", { method: "POST", body: JSON.stringify(body) }), { params: Promise.resolve({ id: "t1" }) });
const answers = (a1: string, a2: string) => [{ questionId: "q1", answer: a1 }, { questionId: "q2", answer: a2 }];

beforeEach(() => {
  vi.clearAllMocks();
  (prisma.agePromotionTest.findUnique as Mock).mockResolvedValue(TEST);
  (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValue(PLACEMENT);
  (prisma.assessmentAge.findFirst as Mock).mockResolvedValue({ id: "age2", ageYear: 8, ageMonth: 2, displayLabel: "8.02" });
  (prisma.$transaction as Mock).mockImplementation(async (cb: (t: typeof tx) => unknown) => cb(tx));
  tx.studentAgeAssessment.updateMany.mockResolvedValue({ count: 1 });
  tx.agePromotionAttempt.findMany.mockResolvedValue([]);
  tx.agePromotionAttempt.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "a1", ...data }));
  (prisma.agePromotionAttempt.findUnique as Mock).mockImplementation(async () => ({ id: "a1", outcome: "PROMOTED", placementId: "p1", studentId: "s1", answers: [] }));
});

describe("retryBlock", () => {
  const now = new Date("2026-12-11T10:00:00Z");
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000);

  it("allows a first attempt", () => expect(retryBlock([], now)).toBeNull());
  it("refuses while an attempt waits for marking", () =>
    expect(retryBlock([{ outcome: "PENDING", gradedAt: null, submittedAt: hoursAgo(1) }], now)?.error).toMatch(/waiting to be marked/));
  it("allows again once the waiting attempt is marked", () =>
    expect(retryBlock([{ outcome: "PENDING", gradedAt: hoursAgo(1), submittedAt: hoursAgo(2) }], now)).toBeNull());
  it("refuses inside the cooldown after a fail and says when", () =>
    expect(retryBlock([{ outcome: "FAILED", gradedAt: hoursAgo(3), submittedAt: hoursAgo(3) }], now)?.error).toMatch(/21 hours/));
  it("allows once the cooldown has passed (edge: exactly at the limit)", () =>
    expect(retryBlock([{ outcome: "FAILED", gradedAt: hoursAgo(PROMOTION_RETRY_COOLDOWN_HOURS), submittedAt: null }], now)).toBeNull());
});

describe("publicAttempt", () => {
  it("keeps only the question and the answer given", () => {
    const out = publicAttempt({ id: "a", answers: [{ questionId: "q1", answer: "4", isCorrect: true, marksAwarded: 1, correctAnswer: "4" }] });
    expect(out.answers).toEqual([{ questionId: "q1", answer: "4" }]);
  });
  it("leaves non-array answers alone", () => expect(publicAttempt({ answers: null }).answers).toBeNull());
});

describe("POST attempts", () => {
  it("refuses a student submitting their own Level Test", async () => {
    as("STUDENT", "s1");
    const res = await post({ placementId: "p1", answers: answers("4", "6") });
    expect(res.status).toBe(403);
    expect(tx.agePromotionAttempt.create).not.toHaveBeenCalled();
  });

  it("refuses a parent", async () => {
    as("PARENT");
    expect((await post({ placementId: "p1", studentId: "s1", answers: answers("4", "6") })).status).toBe(403);
  });

  it("a tutor records a pass: placement moves up, XP paid, student told", async () => {
    as("TEACHER");
    const res = await post({ placementId: "p1", studentId: "s1", answers: answers("4", "x") });
    expect(res.status).toBe(201);
    const created = tx.agePromotionAttempt.create.mock.calls[0][0].data;
    expect(created.outcome).toBe("PROMOTED");
    expect(created.promotedToAgeId).toBe("age2");
    expect(tx.studentAgeAssessment.updateMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: { id: "p1", readyForPromotion: true, currentAgeId: "age1" }, data: expect.objectContaining({ currentAgeId: "age2" }) }),
    );
    expect(awardXP).toHaveBeenCalledWith("s1", expect.any(Number), expect.any(String), "PROMOTION_PASSED", tx, "a1");
    expect(notify).toHaveBeenCalledWith("ASSESSMENT_PROMOTED", "s1", { subject: "MATHEMATICS", fromLevel: "8.01", toLevel: "8.02" });
  });

  it("a fail records the attempt and pays nothing", async () => {
    as("TEACHER");
    (prisma.agePromotionAttempt.findUnique as Mock).mockResolvedValue({ id: "a1", outcome: "FAILED", placementId: "p1", studentId: "s1", answers: [] });
    const res = await post({ placementId: "p1", studentId: "s1", answers: answers("x", "y") });
    expect(res.status).toBe(201);
    expect(tx.agePromotionAttempt.create.mock.calls[0][0].data.outcome).toBe("FAILED");
    expect(awardXP).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });

  it("a second attempt inside the cooldown gets 409 and writes nothing", async () => {
    as("TEACHER");
    tx.agePromotionAttempt.findMany.mockResolvedValue([{ outcome: "FAILED", gradedAt: new Date(Date.now() - 3_600_000), submittedAt: null }]);
    const res = await post({ placementId: "p1", studentId: "s1", answers: answers("4", "6") });
    expect(res.status).toBe(409);
    expect(tx.agePromotionAttempt.create).not.toHaveBeenCalled();
    expect(awardXP).not.toHaveBeenCalled();
  });

  it("refuses while another attempt waits to be marked", async () => {
    as("TEACHER");
    tx.agePromotionAttempt.findMany.mockResolvedValue([{ outcome: "PENDING", gradedAt: null, submittedAt: new Date() }]);
    expect((await post({ placementId: "p1", studentId: "s1", answers: answers("4", "6") })).status).toBe(409);
  });

  it("a concurrent double submit leaves no PENDING orphan: the attempt is only written inside the transaction", async () => {
    as("TEACHER");
    tx.studentAgeAssessment.updateMany.mockResolvedValue({ count: 0 }); // the other request already promoted
    const res = await post({ placementId: "p1", studentId: "s1", answers: answers("4", "6") });
    expect(res.status).toBe(409);
    expect(prisma.agePromotionAttempt.create).not.toHaveBeenCalled();
    expect(tx.agePromotionAttempt.create).not.toHaveBeenCalled();
  });
});

describe("GET attempts", () => {
  const stored = { id: "a1", answers: [{ questionId: "q1", answer: "4", isCorrect: true, marksAwarded: 1 }] };

  it("a parent sees no per-question right or wrong", async () => {
    as("PARENT", "par1");
    (prisma.user.findMany as Mock).mockResolvedValue([{ id: "s1" }]);
    (prisma.agePromotionTest.findUnique as Mock).mockResolvedValue({ id: "t1" });
    (prisma.agePromotionAttempt.findMany as Mock).mockResolvedValue([stored]);
    const body = await (await getAttempts(new NextRequest("http://x/a"), { params: Promise.resolve({ id: "t1" }) })).json();
    expect(JSON.stringify(body.data)).not.toMatch(/isCorrect|marksAwarded/);
  });

  it("staff still see the marking", async () => {
    as("TEACHER");
    (prisma.agePromotionTest.findUnique as Mock).mockResolvedValue({ id: "t1" });
    (prisma.agePromotionAttempt.findMany as Mock).mockResolvedValue([stored]);
    const body = await (await getAttempts(new NextRequest("http://x/a"), { params: Promise.resolve({ id: "t1" }) })).json();
    expect(body.data[0].answers[0].isCorrect).toBe(true);
  });
});

describe("GET promotion test (C-L1)", () => {
  it("a student gets no answer, hint or explanation", async () => {
    as("STUDENT", "s1");
    (prisma.agePromotionTest.findUnique as Mock).mockResolvedValue(TEST);
    const body = await (await getTest(new NextRequest("http://x/t"), { params: Promise.resolve({ id: "t1" }) })).json();
    expect(JSON.stringify(body.data.questions)).not.toMatch(/correctAnswer|hint|explanation/);
    expect(body.data.questions[0].text).toBe("2+2");
  });

  it("a tutor still gets the key", async () => {
    as("TEACHER");
    (prisma.agePromotionTest.findUnique as Mock).mockResolvedValue(TEST);
    const body = await (await getTest(new NextRequest("http://x/t"), { params: Promise.resolve({ id: "t1" }) })).json();
    expect(body.data.questions[0].correctAnswer).toBe("4");
  });
});
