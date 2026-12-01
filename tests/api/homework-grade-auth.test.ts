import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { GET, PATCH } from "@/app/api/academic/homework/[id]/route";

jest.mock("@/lib/auth", () => ({ auth: jest.fn() }));
jest.mock("@/lib/prisma", () => ({
  prisma: { homeworkAssignment: { findUnique: jest.fn(), update: jest.fn() }, $transaction: jest.fn() },
}));

const findUnique = (prisma.homeworkAssignment.findUnique as unknown) as jest.Mock;
const mockAuth = auth as unknown as jest.Mock;
const ctx = { params: Promise.resolve({ id: "hw1" }) };
const req = (method: string, body?: unknown): NextRequest =>
  new NextRequest("http://localhost/api/academic/homework/hw1", { method, body: body === undefined ? undefined : JSON.stringify(body) });

beforeEach(() => jest.clearAllMocks());

describe("homework [id] — staff without a centre fail closed", () => {
  beforeEach(() => {
    mockAuth.mockResolvedValue({ user: { id: "t1", role: "TEACHER", centerId: null } });
    findUnique.mockResolvedValue({
      id: "hw1", studentId: "s1", status: "SUBMITTED", totalMaxScore: 10,
      student: { centerId: null }, exercise: { maxScore: 10 },
    });
  });

  it("GET is forbidden when both the teacher and the student have no centre", async () => {
    expect((await GET(req("GET"), ctx)).status).toBe(403);
  });

  it("PATCH is forbidden when both the teacher and the student have no centre", async () => {
    const res = await PATCH(req("PATCH", { status: "GRADED", totalScore: 5 }), ctx);
    expect(res.status).toBe(403);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
