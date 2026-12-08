// WF-6 on the second register route: POST /api/academic/sessions/[sessionId]/attendance must withdraw the
// untouched catch-up when an absence is corrected to Present or Late, as /api/academic/attendance/bulk does.
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ensureCatchUpForAbsence, withdrawCatchUpForAttendance } from "@/lib/catchups";
import { auditDelete } from "@/lib/audit";
import { POST } from "@/app/api/academic/sessions/[sessionId]/attendance/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditDelete: vi.fn() }));
vi.mock("@/lib/catchups", () => ({ ensureCatchUpForAbsence: vi.fn(), withdrawCatchUpForAttendance: vi.fn() }));
vi.mock("@/lib/rbac", () => ({ hasPermission: () => true, Permissions: { ATTENDANCE_MARK: "ATTENDANCE_MARK" } }));
vi.mock("@/lib/tenancy", () => ({ validateCentreAccess: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { session: { findUnique: vi.fn() }, attendanceRecord: { upsert: vi.fn() } } }));

const mock = (f: unknown): Mock => f as Mock;
const post = (attendance: unknown): Promise<Response> =>
  POST(new NextRequest("http://localhost/api/academic/sessions/s1/attendance", { method: "POST", body: JSON.stringify({ attendance }) }), {
    params: Promise.resolve({ sessionId: "s1" }),
  });

beforeEach(() => {
  vi.clearAllMocks();
  mock(auth).mockResolvedValue({ user: { id: "t1", name: "Tutor", role: "TEACHER", centerId: "c1" } });
  mock(prisma.session.findUnique).mockResolvedValue({ centreId: "c1", tutorId: "t1", studentEnrollments: [{ studentId: "a" }, { studentId: "b" }] });
  mock(prisma.attendanceRecord.upsert).mockImplementation(({ create }) => Promise.resolve({ id: `att-${create.studentId}`, ...create }));
});

it("Present or Late withdraws the untouched catch-up and audits the removal", async () => {
  mock(withdrawCatchUpForAttendance).mockImplementation((id: string) =>
    Promise.resolve(id === "att-a" ? { id: "cu1", status: "PENDING", studentId: "a", sessionId: "s1" } : null),
  );
  const res = await post([{ studentId: "a", status: "LATE" }, { studentId: "b", status: "PRESENT" }]);
  expect(res.status).toBe(200);
  expect((await res.json()).catchUpsWithdrawn).toEqual(["cu1"]);
  expect(mock(auditDelete).mock.calls.map((c) => [c[3], c[4]])).toEqual([["CatchUpPackage", "cu1"]]);
  expect(ensureCatchUpForAbsence).not.toHaveBeenCalled();
});

it("Absent and Excused never withdraw", async () => {
  mock(ensureCatchUpForAbsence).mockResolvedValue(null);
  await post([{ studentId: "a", status: "ABSENT" }, { studentId: "b", status: "EXCUSED" }]);
  expect(withdrawCatchUpForAttendance).not.toHaveBeenCalled();
  expect(auditDelete).not.toHaveBeenCalled();
});
