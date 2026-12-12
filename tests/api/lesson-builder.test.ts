import type { Mock } from "vitest";
import { POST } from "@/app/api/lesson-builder/route";
import { createMocks } from "node-mocks-http";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { createAuditLog } from "@/lib/audit";

vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));

const transactionModule = {
  findFirst: vi.fn(),
  create: vi.fn(),
};

const transactionLesson = {
  create: vi.fn(),
  findFirst: vi.fn(),
  update: vi.fn(),
};

const transactionLessonPlan = {
  upsert: vi.fn(),
};

vi.mock("@/lib/prisma", () => ({
  prisma: {
    course: {
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

describe("/api/lesson-builder", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    (prisma.$transaction as Mock).mockImplementation(async (callback: (tx: unknown) => unknown) =>
      callback({
        module: transactionModule,
        lesson: transactionLesson,
        lessonPlan: transactionLessonPlan,
      })
    );
  });

  it("should return 401 if unauthorized", async () => {
    (auth as Mock).mockResolvedValue(null);

    const { req } = createMocks({ method: "POST" });
    req.json = vi.fn().mockResolvedValue({});

    const response = await POST(req as never);
    expect(response.status).toBe(401);
  });

  it("should create a mathematics lesson plan with a new module", async () => {
    (auth as Mock).mockResolvedValue({
      user: { id: "teacher-1", role: "TEACHER", centerId: "center-1" },
    });

    (prisma.course.findFirst as Mock).mockResolvedValue({
      id: "course-1",
      slug: "advanced-mathematics",
      centerId: "center-1",
    });

    transactionModule.findFirst
      .mockResolvedValueOnce({ order: 2 });
    transactionModule.create.mockResolvedValue({
      id: "module-3",
      title: "Quadratic Equations",
    });
    transactionLesson.create.mockResolvedValue({
      id: "lesson-9",
      title: "Solving with the quadratic formula",
      description: "Apply the quadratic formula to real problems",
      order: 1,
      plan: null,
    });
    transactionLessonPlan.upsert.mockResolvedValue({
      id: "plan-9",
      lessonId: "lesson-9",
      planType: "MATHEMATICS",
      mathExpressions: [
        {
          id: "quadratic-formula",
          title: "Quadratic Formula",
          latex: "\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}",
        },
      ],
    });

    const payload = {
      courseId: "course-1",
      newModuleTitle: "Quadratic Equations",
      lessonTitle: "Solving with the quadratic formula",
      lessonDescription: "Apply the quadratic formula to real problems",
      lessonOrder: 1,
      planType: "MATHEMATICS",
      estimatedDuration: 55,
      objectives: ["Use the quadratic formula accurately"],
      overview: "Students solve quadratic equations using $ax^2 + bx + c = 0$.",
      mathExpressions: [
        {
          id: "quadratic-formula",
          title: "Quadratic Formula",
          latex: "\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}",
        },
      ],
    };

    const { req } = createMocks({
      method: "POST",
      body: payload,
    });
    req.json = vi.fn().mockResolvedValue(payload);

    const response = await POST(req as never);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    // AUD-security-9 (C-L10): the new lesson is audited in the course's centre.
    expect(createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "CREATE", resourceType: "Lesson", resourceId: "lesson-9", centreId: "center-1" })
    );
    expect(prisma.course.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: "course-1",
          centerId: "center-1",
          teacherId: "teacher-1",
        }),
      })
    );
    expect(transactionModule.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          title: "Quadratic Equations",
        }),
      })
    );
    expect(transactionLessonPlan.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          planType: "MATHEMATICS",
        }),
      })
    );
  });
});
