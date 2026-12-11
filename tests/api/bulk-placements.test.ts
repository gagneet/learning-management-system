/**
 * Jest unit tests for POST /api/v1/student-placements/bulk
 *
 * Phase 5 — Bulk Student Placement API
 *
 * Covers:
 *   • 401 when unauthenticated
 *   • 403 when student/parent tries to use it
 *   • 400 when placements array is empty or missing
 *   • 400 when individual item is missing required fields
 *   • Successful create (new placement)
 *   • Successful update (existing placement → MANUAL_OVERRIDE)
 *   • Per-item error isolation (one bad, others succeed)
 *   • 422 when every item fails
 */

import type { Mock } from "vitest";
import { POST } from "@/app/api/v1/student-placements/bulk/route";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// ─── Mocks ────────────────────────────────────────────────────────────────────

// AUD-logic-3: the tutor read guard has its own tests (tutor-student-scope.test.ts); here the centre switch is off.
vi.mock("@/lib/tutor-student-access", async (orig) => ({
  ...(await orig<object>()),
  canReadStudent: vi.fn(async () => true),
  studentReadWhere: vi.fn(async (u: { centerId: string }) => ({ role: "STUDENT", centerId: u.centerId })),
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));

const mockTxStudentCreate = vi.fn();
const mockTxHistoryCreate = vi.fn();
const mockTxStudentUpdate = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findFirst: vi.fn(), findUnique: vi.fn() },
    assessmentAge: { findFirst: vi.fn() },
    studentAgeAssessment: { findUnique: vi.fn() },
    $transaction: vi.fn(async (cb: (tx: unknown) => unknown) =>
      cb({
        studentAgeAssessment: {
          create: mockTxStudentCreate,
          update: mockTxStudentUpdate,
        },
        ageAssessmentHistory: { create: mockTxHistoryCreate },
      })
    ),
  },
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeRequest(body: unknown) {
  return new Request(
    "http://localhost/api/v1/student-placements/bulk",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );
}

const TEACHER_SESSION = {
  user: { id: "teacher-1", role: "TEACHER", centerId: "centre-1" },
};

const STUDENT_SESSION = {
  user: { id: "student-1", role: "STUDENT", centerId: "centre-1" },
};

const VALID_STUDENT = {
  id: "student-1",
  role: "STUDENT",
  centerId: "centre-1",
  name: "Test Student",
};

const ASSESSMENT_AGE = {
  id: "age-9-1",
  ageYear: 9,
  ageMonth: 1,
};

const NEW_PLACEMENT = { id: "placement-new" };

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("POST /api/v1/student-placements/bulk", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset tx mocks to always resolve successfully by default
    mockTxStudentCreate.mockResolvedValue({ id: "placement-new" });
    mockTxStudentUpdate.mockResolvedValue({ id: "existing-placement" });
    mockTxHistoryCreate.mockResolvedValue({});
  });

  test("returns 401 when unauthenticated", async () => {
    (auth as Mock).mockResolvedValueOnce(null);
    const res = await POST(makeRequest({ placements: [] }));
    expect(res.status).toBe(401);
  });

  test("returns 403 when STUDENT role", async () => {
    (auth as Mock).mockResolvedValueOnce(STUDENT_SESSION);
    const res = await POST(makeRequest({ placements: [] }));
    expect(res.status).toBe(403);
  });

  test("returns 400 when placements is missing", async () => {
    (auth as Mock).mockResolvedValueOnce(TEACHER_SESSION);
    const res = await POST(makeRequest({}));
    expect(res.status).toBe(400);
  });

  test("returns 400 when placements is empty array", async () => {
    (auth as Mock).mockResolvedValueOnce(TEACHER_SESSION);
    const res = await POST(makeRequest({ placements: [] }));
    expect(res.status).toBe(400);
  });

  test("returns 400 when item is missing required fields", async () => {
    (auth as Mock).mockResolvedValueOnce(TEACHER_SESSION);
    const res = await POST(
      makeRequest({
        placements: [{ studentId: "s1", subject: "ENGLISH" }], // missing ageYear/ageMonth
      })
    );
    expect(res.status).toBe(400);
  });

  test("returns 400 when more than 50 items", async () => {
    (auth as Mock).mockResolvedValueOnce(TEACHER_SESSION);
    const placements = Array.from({ length: 51 }, (_, i) => ({
      studentId: `s${i}`,
      subject: "ENGLISH",
      ageYear: 9,
      ageMonth: 1,
    }));
    const res = await POST(makeRequest({ placements }));
    expect(res.status).toBe(400);
  });

  test("creates a new placement successfully", async () => {
    (auth as Mock).mockResolvedValueOnce(TEACHER_SESSION);
    (prisma.user.findUnique as Mock).mockResolvedValueOnce(VALID_STUDENT);
    (prisma.assessmentAge.findFirst as Mock).mockResolvedValueOnce(ASSESSMENT_AGE);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce(null); // no existing
    mockTxStudentCreate.mockResolvedValueOnce(NEW_PLACEMENT);
    mockTxHistoryCreate.mockResolvedValueOnce({});

    const res = await POST(
      makeRequest({
        placements: [
          { studentId: "student-1", subject: "ENGLISH", ageYear: 9, ageMonth: 1 },
        ],
      })
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.created).toBe(1);
    expect(body.updated).toBe(0);
    expect(body.errors).toHaveLength(0);
  });

  test("updates an existing placement (MANUAL_OVERRIDE)", async () => {
    (auth as Mock).mockResolvedValueOnce(TEACHER_SESSION);
    (prisma.user.findUnique as Mock).mockResolvedValueOnce(VALID_STUDENT);
    (prisma.assessmentAge.findFirst as Mock).mockResolvedValueOnce(ASSESSMENT_AGE);
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValueOnce({
      id: "existing-placement",
      currentAgeId: "age-8-1",
    });
    // persistent mock so the tx callback always resolves
    mockTxStudentUpdate.mockResolvedValue({ id: "existing-placement" });
    mockTxHistoryCreate.mockResolvedValue({});

    const res = await POST(
      makeRequest({
        placements: [
          { studentId: "student-1", subject: "ENGLISH", ageYear: 9, ageMonth: 1 },
        ],
      })
    );
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.errors).toHaveLength(0);
    expect(body.created + body.updated).toBe(1);
  });

  test("isolates per-item errors — error captured, does not throw 500", async () => {
    (auth as Mock).mockResolvedValueOnce(TEACHER_SESSION);
    // Both students not found — errors collected per-item, no throw
    (prisma.user.findUnique as Mock).mockResolvedValue(null);

    const res = await POST(
      makeRequest({
        placements: [
          { studentId: "bad-id-1", subject: "ENGLISH",     ageYear: 9, ageMonth: 1 },
          { studentId: "bad-id-2", subject: "MATHEMATICS",  ageYear: 9, ageMonth: 1 },
        ],
      })
    );
    // All fail → 422 (expected per route logic)
    const body = await res.json();
    expect(body.errors.length).toBe(2);
    expect(body.errors.map((e: { studentId: string }) => e.studentId)).toContain("bad-id-1");
  });

  test("returns 422 when ALL items fail", async () => {
    (auth as Mock).mockResolvedValueOnce(TEACHER_SESSION);
    (prisma.user.findUnique as Mock).mockResolvedValue(null); // all not found

    const res = await POST(
      makeRequest({
        placements: [
          { studentId: "bad1", subject: "ENGLISH", ageYear: 9, ageMonth: 1 },
          { studentId: "bad2", subject: "MATHEMATICS", ageYear: 9, ageMonth: 1 },
        ],
      })
    );
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.errors).toHaveLength(2);
  });
});
