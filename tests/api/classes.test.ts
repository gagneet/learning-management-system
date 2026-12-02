import type { Mock } from "vitest";
import { GET, POST } from "@/app/api/academic/classes/route";
import { createMocks } from "node-mocks-http";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    center: { findUnique: vi.fn().mockResolvedValue(null) },
    classCohort: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

describe("/api/academic/classes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return 401 if unauthorized", async () => {
    (auth as Mock).mockResolvedValue(null);
    const { req } = createMocks({
      method: "GET",
      url: "http://localhost/api/academic/classes"
    });
    const response = await GET(req as never);
    expect(response.status).toBe(401);
  });

  it("should return 403 if user is a student", async () => {
    (auth as Mock).mockResolvedValue({
      user: { role: "STUDENT", centerId: "center-1" },
    });
    const { req } = createMocks({
      method: "GET",
      url: "http://localhost/api/academic/classes"
    });
    const response = await GET(req as never);
    expect(response.status).toBe(403);
  });

  it("should return classes for teacher", async () => {
    (auth as Mock).mockResolvedValue({
      user: { role: "TEACHER", centerId: "center-1" },
    });
    const mockClasses = [{ id: "class-1", name: "Math" }];
    (prisma.classCohort.findMany as Mock).mockResolvedValue(mockClasses);

    const { req } = createMocks({
      method: "GET",
      url: "http://localhost/api/academic/classes"
    });
    const response = await GET(req as never);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toEqual(mockClasses);
    expect(prisma.classCohort.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ centreId: "center-1" }),
      })
    );
  });

  it("should create a new class if admin", async () => {
    (auth as Mock).mockResolvedValue({
      user: { role: "CENTER_ADMIN", centerId: "center-1" },
    });
    const newClass = { id: "class-2", name: "Science" };
    (prisma.classCohort.create as Mock).mockResolvedValue(newClass);
    (prisma.user.findUnique as Mock).mockResolvedValue({ id: "teacher-1", centerId: "center-1", role: "TEACHER" });

    const { req } = createMocks({
      method: "POST",
      body: {
        name: "Science",
        subject: "STEM",
        startDate: "2026-03-01",
        teacherId: "teacher-1",
      },
    });

    // Mock request.json()
    req.json = vi.fn().mockResolvedValue(req.body);

    const response = await POST(req as never);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(prisma.classCohort.create).toHaveBeenCalled();
    // No maxCapacity given → the centre's default group size (lib/tutoring/capacity.ts)
    expect((prisma.classCohort.create as Mock).mock.calls[0][0].data.maxCapacity).toBe(5);
  });
});
