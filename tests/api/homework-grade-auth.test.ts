import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { GET, PATCH } from "@/app/api/v1/homework/[id]/route";

vi.mock("@/lib/marking/ownership-db", () => ({ markBlock: vi.fn(async () => null), releaseClaim: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: { homeworkAssignment: { findUnique: vi.fn(), update: vi.fn() }, user: { count: vi.fn(async () => 0) }, $transaction: vi.fn() },
}));

const findUnique = (prisma.homeworkAssignment.findUnique as unknown) as Mock;
const mockAuth = auth as unknown as Mock;
const ctx = { params: Promise.resolve({ id: "hw1" }) };
const req = (method: string, body?: unknown): NextRequest =>
  new NextRequest("http://localhost/api/v1/homework/hw1", { method, body: body === undefined ? undefined : JSON.stringify(body) });

beforeEach(() => vi.clearAllMocks());

describe("homework [id] — staff without a centre fail closed", () => {
  beforeEach(() => {
    mockAuth.mockResolvedValue({ user: { id: "t1", role: "TEACHER", centerId: null } });
    findUnique.mockResolvedValue({
      id: "hw1", studentId: "s1", status: "SUBMITTED", totalMaxScore: 10,
      student: { centerId: null }, exercise: { maxScore: 10 },
    });
  });

  it("GET is not found when both the teacher and the student have no centre (canReadStudent: nobody)", async () => {
    expect((await GET(req("GET"), ctx)).status).toBe(404);
  });

  it("PATCH is forbidden when both the teacher and the student have no centre", async () => {
    const res = await PATCH(req("PATCH", { status: "GRADED", totalScore: 5 }), ctx);
    expect(res.status).toBe(403);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
