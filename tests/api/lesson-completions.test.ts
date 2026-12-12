/**
 * Jest unit tests for POST /api/v1/student-placements/[id]/lesson-completions
 *
 * Phase 4 — Assessment Engine: Lesson Completion API
 *
 * Covers:
 *   • Unauthenticated → 401
 *   • Student submitting their own lesson → 201
 *   • Student submitting another student's placement → 403
 *   • Invalid lessonId → 404
 *   • Subject mismatch → 400
 *   • Lesson from a different level than the placement's current level → 400
 *   • Student cannot self-grade (MARKED/COMPLETED) → 400
 *   • SUBMITTED status triggers notification to tutor (fire-and-forget)
 *   • MARKED status recounts the level (refreshLessonProgress; the rule itself: tests/api/lesson-progress.test.ts)
 *   • AUD-security-7 (C-M2, C-L6): a student can't undo marking; grader fields are checked
 */

import type { Mock } from "vitest";
import { POST, GET } from "@/app/api/v1/student-placements/[id]/lesson-completions/route";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { markBlock } from "@/lib/marking/ownership-db";
import { refreshLessonProgress } from "@/lib/academic/lesson-progress";

// ─── Mocks ────────────────────────────────────────────────────────────────────

vi.mock("@/lib/academic/lesson-progress", () => ({ refreshLessonProgress: vi.fn(async () => false) }));
vi.mock("@/lib/marking/ownership-db", () => ({ markBlock: vi.fn(async () => null), releaseClaim: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    studentAgeAssessment: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    ageAssessmentLesson: {
      findUnique: vi.fn(),
      count: vi.fn().mockResolvedValue(0), // no centre override of the platform lesson
    },
    ageLessonCompletion: {
      findUnique: vi.fn().mockResolvedValue(null),
      upsert: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
    },
    notification: {
      create: vi.fn().mockResolvedValue({}),
    },
    user: {
      findUnique: vi.fn(),
    },
    session: {
      count: vi.fn(),
    },
    center: {
      findUnique: vi.fn().mockResolvedValue({ settings: null }), // "own students only" switch: off
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/v1/student-placements/placement-1/lesson-completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function makeGetRequest() {
  return new Request(
    "http://localhost/api/v1/student-placements/placement-1/lesson-completions",
    { method: "GET" }
  );
}

const STUDENT_SESSION = {
  user: { id: "student-1", role: "STUDENT", centerId: "centre-1" },
};
const TEACHER_SESSION = {
  user: { id: "teacher-1", role: "TEACHER", centerId: "centre-1" },
};

const PLACEMENT = {
  id: "placement-1",
  studentId: "student-1",
  centreId: "centre-1",
  subject: "MATHEMATICS",
  currentAgeId: "age-1",
  lessonsCompleted: 10,
  readyForPromotion: false,
  student: { parentId: null },
};

const LESSON = {
  id: "lesson-1",
  subject: "MATHEMATICS",
  lessonNumber: 5,
  assessmentAgeId: "age-1",
  centreId: null, // platform lesson
  difficultyScore: 20,
};

const COMPLETION_RECORD = {
  id: "comp-1",
  studentId: "student-1",
  placementId: "placement-1",
  lessonId: "lesson-1",
  status: "IN_PROGRESS",
  score: null,
  percentageScore: null,
  completedAt: null,
  timeSpentMinutes: null,
  feedback: null,
  gradedById: null,
  gradedAt: null,
  lesson: { id: "lesson-1", subject: "MATHEMATICS", lessonNumber: 5, title: "Fractions", difficultyScore: 20 },
  gradedBy: null,
};

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("POST /api/v1/student-placements/[id]/lesson-completions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("returns 401 when unauthenticated", async () => {
    (auth as Mock).mockResolvedValueOnce(null);
    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "IN_PROGRESS" }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(401);
  });

  test("returns 404 when placement not found", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(null);
    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "IN_PROGRESS" }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(404);
  });

  test("returns 403 when student accesses another student's placement", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce({
      ...PLACEMENT,
      studentId: "other-student",
    });
    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "IN_PROGRESS" }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(403);
  });

  test("returns 400 when lessonId missing", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(PLACEMENT);
    const res = await POST(makeRequest({ status: "IN_PROGRESS" }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(400);
  });

  test("returns 400 when status missing", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(PLACEMENT);
    const res = await POST(makeRequest({ lessonId: "lesson-1" }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(400);
  });

  test("returns 404 when lesson not found", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(PLACEMENT);
    (prisma.ageAssessmentLesson.findUnique as Mock).mockResolvedValueOnce(null);
    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "IN_PROGRESS" }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(404);
  });

  test("returns 400 when lesson subject does not match placement subject", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(PLACEMENT);
    (prisma.ageAssessmentLesson.findUnique as Mock).mockResolvedValueOnce({
      ...LESSON,
      subject: "ENGLISH", // mismatch
    });
    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "IN_PROGRESS" }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/subject/i);
  });

  test("returns 400 when lesson is not at the placement's current level", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(PLACEMENT);
    (prisma.ageAssessmentLesson.findUnique as Mock).mockResolvedValueOnce({ ...LESSON, assessmentAgeId: "age-2" });
    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "IN_PROGRESS" }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(400);
    expect(prisma.ageLessonCompletion.upsert).not.toHaveBeenCalled();
  });

  test("student cannot mark their own lesson as MARKED (no self-promotion)", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(PLACEMENT);
    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "MARKED", score: 100 }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(400);
    expect(prisma.ageLessonCompletion.upsert).not.toHaveBeenCalled();
  });

  test("student can update their own lesson to IN_PROGRESS (201)", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(PLACEMENT);
    (prisma.ageAssessmentLesson.findUnique as Mock).mockResolvedValueOnce(LESSON);
    (prisma.ageLessonCompletion.create as Mock).mockResolvedValueOnce(COMPLETION_RECORD);

    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "IN_PROGRESS" }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.status).toBe("IN_PROGRESS");
  });

  test("student submitting SUBMITTED notifies tutor (non-blocking)", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock)
      .mockResolvedValueOnce(PLACEMENT) // initial placement fetch
      .mockResolvedValueOnce({ placedById: "teacher-1" }); // for notification
    (prisma.ageAssessmentLesson.findUnique as Mock).mockResolvedValueOnce(LESSON);
    (prisma.ageLessonCompletion.create as Mock).mockResolvedValueOnce({
      ...COMPLETION_RECORD,
      status: "SUBMITTED",
      completedAt: new Date().toISOString(),
    });
    (prisma.user.findUnique as Mock).mockResolvedValueOnce({ name: "Test Student" });
    (prisma.notification.create as Mock).mockResolvedValueOnce({});

    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "SUBMITTED" }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(201);
    // Notification.create should have been called
    await new Promise(process.nextTick); // flush microtasks
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ type: "ASSESSMENT_LESSON_SUBMITTED" }),
      })
    );
  });

  test("rejects a platform lesson the placement's centre has superseded (400)", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(PLACEMENT);
    (prisma.ageAssessmentLesson.findUnique as Mock).mockResolvedValueOnce(LESSON);
    (prisma.ageAssessmentLesson.count as Mock).mockResolvedValueOnce(1); // centre override exists
    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "IN_PROGRESS" }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(400);
    expect(prisma.ageLessonCompletion.upsert).not.toHaveBeenCalled();
  });

  test("rejects another centre's lesson (400)", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(PLACEMENT);
    (prisma.ageAssessmentLesson.findUnique as Mock).mockResolvedValueOnce({ ...LESSON, centreId: "centre-2" });
    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "IN_PROGRESS" }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(400);
  });

  test("MARKED status recounts the level's lessons for the placement (R2-1)", async () => {
    (auth as Mock).mockResolvedValueOnce(TEACHER_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce({ ...PLACEMENT, lessonsCompleted: 5, readyForPromotion: false, currentAgeId: "age-1" });
    (prisma.ageAssessmentLesson.findUnique as Mock).mockResolvedValueOnce(LESSON);
    (prisma.ageLessonCompletion.upsert as Mock).mockResolvedValueOnce({ ...COMPLETION_RECORD, status: "MARKED" });

    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "MARKED", score: 85 }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(201);
    expect(refreshLessonProgress).toHaveBeenCalledWith(expect.objectContaining({ id: "placement-1", centreId: PLACEMENT.centreId }));
  });

  // WF-11 (review on #110): the owner check runs even when the lesson has no completion row yet.
  test("a verdict on a lesson with no completion row still checks the owner (403 from markBlock)", async () => {
    (auth as Mock).mockResolvedValueOnce({ user: { id: "assessor-1", role: "ASSESSOR", centerId: "centre-1" } });
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(PLACEMENT);
    (prisma.ageAssessmentLesson.findUnique as Mock).mockResolvedValueOnce(LESSON);
    (prisma.ageLessonCompletion.findUnique as Mock).mockResolvedValueOnce(null);
    (markBlock as Mock).mockResolvedValueOnce({ status: 403, error: "The tutor checks this work." });
    const res = await POST(makeRequest({ lessonId: "lesson-1", status: "MARKED", score: 85 }), {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(403);
    expect(markBlock).toHaveBeenCalledWith(expect.objectContaining({ id: "assessor-1" }), "LESSON", null, "centre-1");
    expect(prisma.ageLessonCompletion.upsert).not.toHaveBeenCalled();
  });

  // ─── AUD-security-7 (C-M2): a student's write can't undo marking ─────────────
  describe("student writes on an existing completion", () => {
    /** `notifies`: the write goes through and the tutor lookup for the notice runs. */
    const studentWrites = (prior: { status: string } | null, notifies = false) => {
      (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
      (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(PLACEMENT);
      if (notifies) (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce({ placedById: "teacher-1" });
      (prisma.ageAssessmentLesson.findUnique as Mock).mockResolvedValueOnce(LESSON);
      (prisma.ageLessonCompletion.findUnique as Mock).mockResolvedValueOnce(prior && { id: "comp-1", maxScore: 100, ...prior });
      if (notifies) (prisma.user.findUnique as Mock).mockResolvedValueOnce({ name: "Test Student" });
    };

    test.each(["MARKED", "COMPLETED", "SUBMITTED"])("SUBMITTED on a %s completion gets 409 and the row is unchanged", async (prior) => {
      studentWrites({ status: prior });
      const res = await POST(makeRequest({ lessonId: "lesson-1", status: "SUBMITTED" }), { params: Promise.resolve({ id: "placement-1" }) });
      expect(res.status).toBe(409);
      expect(prisma.ageLessonCompletion.upsert).not.toHaveBeenCalled();
      expect(prisma.ageLessonCompletion.update).not.toHaveBeenCalled();
      expect(prisma.notification.create).not.toHaveBeenCalled();
    });

    test("IN_PROGRESS on a MARKED completion gets 409", async () => {
      studentWrites({ status: "MARKED" });
      const res = await POST(makeRequest({ lessonId: "lesson-1", status: "IN_PROGRESS" }), { params: Promise.resolve({ id: "placement-1" }) });
      expect(res.status).toBe(409);
      expect(prisma.ageLessonCompletion.update).not.toHaveBeenCalled();
    });

    test("IN_PROGRESS → SUBMITTED writes only while the row is still open, and notifies once", async () => {
      studentWrites({ status: "IN_PROGRESS" }, true);
      (prisma.ageLessonCompletion.update as Mock).mockResolvedValueOnce({ ...COMPLETION_RECORD, status: "SUBMITTED" });
      const res = await POST(makeRequest({ lessonId: "lesson-1", status: "SUBMITTED" }), { params: Promise.resolve({ id: "placement-1" }) });
      expect(res.status).toBe(201);
      const where = (prisma.ageLessonCompletion.update as Mock).mock.calls[0][0].where;
      expect(where.status).toEqual({ in: ["NOT_STARTED", "IN_PROGRESS", "NEEDS_REVISION"] });
      expect(prisma.notification.create).toHaveBeenCalledTimes(1);
    });

    test("NEEDS_REVISION → SUBMITTED is allowed", async () => {
      studentWrites({ status: "NEEDS_REVISION" }, true);
      (prisma.ageLessonCompletion.update as Mock).mockResolvedValueOnce({ ...COMPLETION_RECORD, status: "SUBMITTED" });
      const res = await POST(makeRequest({ lessonId: "lesson-1", status: "SUBMITTED" }), { params: Promise.resolve({ id: "placement-1" }) });
      expect(res.status).toBe(201);
    });

    test("a mark landing between the read and the write gets 409 (conditional update matched no row)", async () => {
      studentWrites({ status: "IN_PROGRESS" });
      (prisma.ageLessonCompletion.update as Mock).mockRejectedValueOnce(Object.assign(new Error("not found"), { code: "P2025" }));
      const res = await POST(makeRequest({ lessonId: "lesson-1", status: "SUBMITTED" }), { params: Promise.resolve({ id: "placement-1" }) });
      expect(res.status).toBe(409);
      expect(prisma.notification.create).not.toHaveBeenCalled();
    });

    test("a student never sets the session on a completion", async () => {
      studentWrites(null);
      (prisma.ageLessonCompletion.create as Mock).mockResolvedValueOnce(COMPLETION_RECORD);
      const res = await POST(makeRequest({ lessonId: "lesson-1", status: "IN_PROGRESS", sessionId: "other-centre-session" }), { params: Promise.resolve({ id: "placement-1" }) });
      expect(res.status).toBe(201);
      expect((prisma.ageLessonCompletion.create as Mock).mock.calls[0][0].data.sessionId).toBeUndefined();
    });
  });

  // ─── AUD-security-7 (C-L6): grader fields are checked ──────────────────────
  describe("grader validation", () => {
    const graderWrites = (prior: { status: string; maxScore?: number } | null = { status: "SUBMITTED" }) => {
      (auth as Mock).mockResolvedValueOnce(TEACHER_SESSION);
      (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(PLACEMENT);
      (prisma.ageAssessmentLesson.findUnique as Mock).mockResolvedValueOnce(LESSON);
      (prisma.ageLessonCompletion.findUnique as Mock).mockResolvedValueOnce(prior && { id: "comp-1", maxScore: 100, ...prior });
    };

    test.each([
      ["a string score", { score: "85" }],
      ["a score above the maximum", { score: 101 }],
      ["a negative score", { score: -1 }],
      ["a non-number time spent", { timeSpentMinutes: "ten" }],
      ["feedback that is not text", { feedback: { html: "x" } }],
    ])("%s gets 400", async (_label, extra) => {
      graderWrites();
      const res = await POST(makeRequest({ lessonId: "lesson-1", status: "MARKED", score: 80, ...extra }), { params: Promise.resolve({ id: "placement-1" }) });
      expect(res.status).toBe(400);
      expect(prisma.ageLessonCompletion.upsert).not.toHaveBeenCalled();
    });

    test("a score up to the row's own maximum is fine", async () => {
      graderWrites({ status: "SUBMITTED", maxScore: 20 });
      (prisma.ageLessonCompletion.upsert as Mock).mockResolvedValueOnce({ ...COMPLETION_RECORD, status: "MARKED" });
      const res = await POST(makeRequest({ lessonId: "lesson-1", status: "MARKED", score: 20 }), { params: Promise.resolve({ id: "placement-1" }) });
      expect(res.status).toBe(201);
    });

    test("COMPLETED is refused while another marker's claim holds it", async () => {
      graderWrites();
      (markBlock as Mock).mockResolvedValueOnce({ status: 409, error: "Someone else is marking this." });
      const res = await POST(makeRequest({ lessonId: "lesson-1", status: "COMPLETED" }), { params: Promise.resolve({ id: "placement-1" }) });
      expect(res.status).toBe(409);
      expect(prisma.ageLessonCompletion.upsert).not.toHaveBeenCalled();
    });

    test("a session from another centre gets 400", async () => {
      graderWrites();
      (prisma.session.count as Mock).mockResolvedValueOnce(0);
      const res = await POST(makeRequest({ lessonId: "lesson-1", status: "MARKED", score: 80, sessionId: "s-other" }), { params: Promise.resolve({ id: "placement-1" }) });
      expect(res.status).toBe(400);
      expect(prisma.ageLessonCompletion.upsert).not.toHaveBeenCalled();
    });

    test("marking leaves the student's time spent alone when none is sent", async () => {
      graderWrites();
      (prisma.ageLessonCompletion.upsert as Mock).mockResolvedValueOnce({ ...COMPLETION_RECORD, status: "MARKED" });
      await POST(makeRequest({ lessonId: "lesson-1", status: "MARKED", score: 80 }), { params: Promise.resolve({ id: "placement-1" }) });
      const update = (prisma.ageLessonCompletion.upsert as Mock).mock.calls[0][0].update;
      expect(update).not.toHaveProperty("timeSpentMinutes");
      expect(update).not.toHaveProperty("sessionId");
    });
  });
});

// ─── GET tests ────────────────────────────────────────────────────────────────

describe("GET /api/v1/student-placements/[id]/lesson-completions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("returns 401 unauthenticated", async () => {
    (auth as Mock).mockResolvedValueOnce(null);
    const res = await GET(makeGetRequest() as never, {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(401);
  });

  test("returns 404 when placement not found", async () => {
    (auth as Mock).mockResolvedValueOnce(TEACHER_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(null);
    const res = await GET(makeGetRequest() as never, {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(404);
  });

  test("teacher can list completions for a placement", async () => {
    (auth as Mock).mockResolvedValueOnce(TEACHER_SESSION);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce({
      ...PLACEMENT,
      student: { parentId: null },
    });
    (prisma.ageLessonCompletion.findMany as Mock).mockResolvedValueOnce([
      COMPLETION_RECORD,
    ]);
    const res = await GET(makeGetRequest() as never, {
      params: Promise.resolve({ id: "placement-1" }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
  });
});
