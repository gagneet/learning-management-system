// Spelling Age: recorded alongside Reading and Numeracy Age on a subject assessment (NAPLAN reports Spelling separately).
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { POST as recordAssessment } from "@/app/api/v1/assessments/route";
import { POST as createAssessment, PATCH as updateAssessment } from "@/app/api/v1/students/[id]/assessments/route";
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
    user: { findUnique: vi.fn() },
    course: { findUnique: vi.fn() },
    subjectAssessment: { findUnique: vi.fn(), upsert: vi.fn(), create: vi.fn(), update: vi.fn() },
    academicProfileLog: { create: vi.fn() },
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));

const db = prisma as unknown as {
  user: { findUnique: Mock };
  course: { findUnique: Mock };
  subjectAssessment: { findUnique: Mock; upsert: Mock; create: Mock; update: Mock };
  academicProfileLog: { create: Mock };
};

const post = (url: string, body: object, method = "POST") =>
  new NextRequest(url, { method, body: JSON.stringify(body), headers: { "content-type": "application/json" } });
const params = { params: Promise.resolve({ id: "s1" }) };

beforeEach(() => {
  vi.clearAllMocks();
  (auth as Mock).mockResolvedValue({ user: { id: "t1", name: "Tutor", role: "TEACHER", centerId: "c1" } });
  db.user.findUnique.mockResolvedValue({ role: "STUDENT", centerId: "c1" });
  db.course.findUnique.mockResolvedValue({ centerId: "c1" });
  const saved = { id: "a1", assessedGradeLevel: 4, spellingAge: 8.5, course: { centerId: "c1" } };
  db.subjectAssessment.upsert.mockResolvedValue(saved);
  db.subjectAssessment.create.mockResolvedValue(saved);
  db.subjectAssessment.update.mockResolvedValue(saved);
});

it("POST /api/v1/assessments stores the spelling age", async () => {
  db.subjectAssessment.findUnique.mockResolvedValue(null);
  const res = await recordAssessment(post("http://x/api/v1/assessments", { studentId: "s1", courseId: "k1", assessedGradeLevel: 4, spellingAge: "8.5" }));
  expect(res.status).toBe(200);
  const { create, update } = db.subjectAssessment.upsert.mock.calls[0][0];
  expect(create.spellingAge).toBe(8.5);
  expect(update.spellingAge).toBe(8.5);
  expect((await res.json()).spellingAge).toBe(8.5);
});

it("POST /api/v1/assessments clears the spelling age when it is left blank", async () => {
  db.subjectAssessment.findUnique.mockResolvedValue(null);
  await recordAssessment(post("http://x/api/v1/assessments", { studentId: "s1", courseId: "k1", assessedGradeLevel: 4, spellingAge: "" }));
  const { create, update } = db.subjectAssessment.upsert.mock.calls[0][0];
  expect(create.spellingAge).toBeNull();
  expect(update.spellingAge).toBeNull(); // an existing record is cleared too
});

it("POST /api/v1/students/:id/assessments creates with a spelling age", async () => {
  db.subjectAssessment.findUnique.mockResolvedValue(null);
  const res = await createAssessment(post("http://x/api/v1/students/s1/assessments", { courseId: "k1", assessedGradeLevel: 4, spellingAge: 8.5 }), params);
  expect(res.status).toBe(201);
  expect(db.subjectAssessment.create.mock.calls[0][0].data.spellingAge).toBe(8.5);
});

it("PATCH /api/v1/students/:id/assessments updates the spelling age", async () => {
  db.subjectAssessment.findUnique.mockResolvedValue({ assessedGradeLevel: 4 });
  const res = await updateAssessment(post("http://x/api/v1/students/s1/assessments", { courseId: "k1", spellingAge: 9 }, "PATCH"), params);
  expect(res.status).toBe(200);
  expect(db.subjectAssessment.update.mock.calls[0][0].data.spellingAge).toBe(9);
});
