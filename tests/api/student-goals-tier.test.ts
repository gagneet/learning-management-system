// @featuretrace:student-pages — Goals by age: students 14+ set their own goals; younger students' goals are set by staff.
// Layer: test
// Related: app/api/v1/student-goals/route.ts, lib/student-pages.ts (canCreateGoals)
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { POST } from "@/app/api/v1/student-goals/route";

// AUD-logic-3: the tutor read guard has its own tests (tutor-student-scope.test.ts); here the centre switch is off.
vi.mock("@/lib/tutor-student-access", async (orig) => ({
  ...(await orig<object>()),
  canReadStudent: vi.fn(async () => true),
  studentReadWhere: vi.fn(async (u: { centerId: string }) => ({ role: "STUDENT", centerId: u.centerId })),
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn() }));
vi.mock("@/lib/academic/route-helpers", async (orig) => ({ ...(await orig<object>()), centreTimezone: vi.fn(async () => "Australia/Sydney") }));
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: vi.fn() }, studentGoal: { create: vi.fn() } },
}));

const m = <T>(fn: T) => fn as unknown as Mock;
const yearsAgo = (n: number) => new Date(Date.UTC(new Date().getUTCFullYear() - n, 0, 1));
const as = (role: string, id: string) => m(auth).mockResolvedValue({ user: { id, name: role, role, centerId: "c1" } });
const student = (dob: Date | null) => m(prisma.user.findUnique).mockResolvedValue({ centerId: "c1", role: "STUDENT", dateOfBirth: dob });
const post = () =>
  POST(new NextRequest("http://localhost/api/v1/student-goals", { method: "POST", body: JSON.stringify({ studentId: "s1", goalText: "Read 3 books" }) }));

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.studentGoal.create).mockResolvedValue({ id: "g1", category: null, targetDate: null });
});

describe("POST /api/v1/student-goals — who may set a goal", () => {
  it("positive: a 15-year-old sets their own goal", async () => {
    as("STUDENT", "s1");
    student(yearsAgo(15));
    expect((await post()).status).toBe(201);
  });
  it("negative: a 10-year-old cannot (their tutor sets goals with them)", async () => {
    as("STUDENT", "s1");
    student(yearsAgo(10));
    expect((await post()).status).toBe(403);
    expect(prisma.studentGoal.create).not.toHaveBeenCalled();
  });
  it("edge: a tutor sets a goal for a 7-year-old", async () => {
    as("TEACHER", "t1");
    student(yearsAgo(7));
    expect((await post()).status).toBe(201);
  });
});
