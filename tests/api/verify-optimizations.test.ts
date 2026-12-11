import type { Mock } from "vitest";
import { GET as getHelpRequests } from "@/app/api/academic/help-requests/route";
import { GET as getHomework } from "@/app/api/v1/homework/route";
import { createMocks } from "node-mocks-http";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// AUD-logic-3: the tutor read guard has its own tests (tutor-student-scope.test.ts); here the centre switch is off.
vi.mock("@/lib/tutor-student-access", async (orig) => ({
  ...(await orig<object>()),
  canReadStudent: vi.fn(async () => true),
  studentReadWhere: vi.fn(async (u: { centerId: string }) => ({ role: "STUDENT", centerId: u.centerId })),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    helpRequest: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    homeworkAssignment: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    user: {
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

describe("Bolt Optimizations Verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Help Requests API Optimization", () => {
    it("should use direct centreId filter for staff users instead of relation join", async () => {
      (auth as Mock).mockResolvedValue({
        user: { id: "tutor-1", role: "TEACHER", centerId: "center-1" },
      });

      const { req } = createMocks({
        method: "GET",
        url: "http://localhost/api/academic/help-requests",
      });

      await getHelpRequests(req as never);

      expect(prisma.helpRequest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            centreId: "center-1",
          }),
        })
      );

      // Verify no student join is used for center filtering
      const call = (prisma.helpRequest.findMany as Mock).mock.calls[0][0];
      expect(call.where.student).toBeUndefined();
    });
  });

  describe("Homework API Optimization and Fix", () => {
    it("should apply centreId filter for staff users", async () => {
      (auth as Mock).mockResolvedValue({
        user: { id: "tutor-1", role: "TEACHER", centerId: "center-1" },
      });

      const { req } = createMocks({
        method: "GET",
        url: "http://localhost/api/v1/homework",
      });

      await getHomework(req as never);

      expect(prisma.homeworkAssignment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            centreId: "center-1",
          }),
        })
      );
    });

    it("should not call findUnique for student center verification when studentId is not provided", async () => {
        (auth as Mock).mockResolvedValue({
          user: { id: "tutor-1", role: "TEACHER", centerId: "center-1" },
        });

        const { req } = createMocks({
          method: "GET",
          url: "http://localhost/api/v1/homework",
        });

        await getHomework(req as never);

        expect(prisma.user.findUnique).not.toHaveBeenCalled();
      });
  });
});
