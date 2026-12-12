import type { Mock } from "vitest";
import { POST } from "@/app/api/academic/sessions/presence/route";
import { createMocks } from "node-mocks-http";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    studentSessionEnrollment: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    sessionPresenceLog: {
      create: vi.fn(),
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

describe("/api/academic/sessions/presence", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should update activeMs on heartbeat", async () => {
    (auth as Mock).mockResolvedValue({
      user: { id: "student-1", role: "STUDENT", centerId: "center-1" },
    });

    const lastActive = new Date(Date.now() - 30000); // 30s ago
    const mockEnrollment = {
      id: "enr-1",
      studentId: "student-1",
      sessionId: "sess-1",
      centreId: "center-1",
      lastActiveAt: lastActive,
      activeMs: 1000,
      endedAt: null,
      session: { status: "LIVE" },
    };

    (prisma.studentSessionEnrollment.findUnique as Mock).mockResolvedValue(mockEnrollment);
    (prisma.studentSessionEnrollment.updateMany as Mock).mockResolvedValue({ count: 1 });

    const { req } = createMocks({
      method: "POST",
      body: {
        sessionId: "sess-1",
        enrollmentId: "enr-1",
        event: "HEARTBEAT",
      },
    });
    req.json = vi.fn().mockResolvedValue(req.body);

    const response = await POST(req as never);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.activeMs).toBeGreaterThan(1000);
    expect(prisma.sessionPresenceLog.create).toHaveBeenCalled();
    // Atomic increment, conditional on lastActiveAt so concurrent heartbeats can't double-count
    expect(prisma.studentSessionEnrollment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "enr-1", lastActiveAt: lastActive },
        data: expect.objectContaining({
          activeMs: { increment: expect.any(Number) },
        }),
      })
    );
  });
});
