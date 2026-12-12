// The attendance screen lists the absent students who got a catch-up package from details.catchUpsGenerated.
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ensureCatchUpForAbsence, withdrawCatchUpForAttendance } from "@/lib/catchups";
import { createAuditLog } from "@/lib/audit";
import { POST } from "@/app/api/academic/attendance/bulk/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));
vi.mock("@/lib/catchups", () => ({ ensureCatchUpForAbsence: vi.fn(), withdrawCatchUpForAttendance: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: { session: { findUnique: vi.fn() }, attendanceRecord: { upsert: vi.fn() } },
}));

const mock = (f: unknown): Mock => f as Mock;
const post = (body: unknown): NextRequest =>
  new NextRequest("http://localhost/api/academic/attendance/bulk", { method: "POST", body: JSON.stringify(body), headers: { "x-real-ip": "10.0.0.7" } });

beforeEach(() => {
  vi.clearAllMocks();
  mock(auth).mockResolvedValue({ user: { id: "t1", name: "Tutor", role: "TEACHER", centerId: "c1" } });
  mock(prisma.session.findUnique).mockResolvedValue({
    id: "s1", tutorId: "t1", centreId: "c1",
    studentEnrollments: [
      { studentId: "a", student: { id: "a", name: "Ava" } },
      { studentId: "b", student: { id: "b", name: "Ben" } },
    ],
  });
  mock(prisma.attendanceRecord.upsert).mockImplementation(({ create }) => Promise.resolve({ id: `att-${create.studentId}`, ...create }));
});

it("returns the absent students who got a new catch-up, by name, where the screen reads them", async () => {
  mock(ensureCatchUpForAbsence).mockResolvedValue({ id: "cu1", status: "PENDING" });
  const res = await POST(post({ sessionId: "s1", attendanceRecords: [{ studentId: "a", status: "ABSENT" }, { studentId: "b", status: "PRESENT" }] }));
  const data = await res.json();
  expect(res.status).toBe(200);
  expect(data.details.catchUpsGenerated).toEqual([{ catchUpPackageId: "cu1", studentId: "a", studentName: "Ava" }]);
  expect(data.results.catchUpsGenerated).toBe(1);
});

it("lists no one when the absence already had a catch-up (re-saving the register)", async () => {
  mock(ensureCatchUpForAbsence).mockResolvedValue(null);
  const data = await (await POST(post({ sessionId: "s1", attendanceRecords: [{ studentId: "a", status: "ABSENT" }] }))).json();
  expect(data.details.catchUpsGenerated).toEqual([]);
});

// WF-6: marked absent, then the student arrived.
it("Present or Late withdraws the untouched catch-up made for the absence, names the student and audits the removal", async () => {
  mock(withdrawCatchUpForAttendance).mockImplementation((id: string) => Promise.resolve(id === "att-a" ? { id: "cu1", status: "PENDING", studentId: "a", sessionId: "s1" } : null));
  const data = await (await POST(post({ sessionId: "s1", attendanceRecords: [{ studentId: "a", status: "LATE" }, { studentId: "b", status: "PRESENT" }] }))).json();
  expect(data.details.catchUpsWithdrawn).toEqual([{ catchUpPackageId: "cu1", studentId: "a", studentName: "Ava" }]);
  expect(data.results.catchUpsWithdrawn).toBe(1);
  expect(mock(createAuditLog).mock.calls.map((c) => [c[0].action, c[0].resourceType])).toContainEqual(["DELETE", "CatchUpPackage"]);
  expect(ensureCatchUpForAbsence).not.toHaveBeenCalled();
});

it("Absent and Excused never withdraw a catch-up", async () => {
  mock(ensureCatchUpForAbsence).mockResolvedValue(null);
  await POST(post({ sessionId: "s1", attendanceRecords: [{ studentId: "a", status: "ABSENT" }, { studentId: "b", status: "EXCUSED" }] }));
  expect(withdrawCatchUpForAttendance).not.toHaveBeenCalled();
});

// Review on PR #101: a user with no name was audited with userName null.
it("audits a nameless user by email", async () => {
  mock(auth).mockResolvedValue({ user: { id: "t1", name: null, email: "t@x.com", role: "TEACHER", centerId: "c1" } });
  await POST(post({ sessionId: "s1", attendanceRecords: [{ studentId: "b", status: "PRESENT" }] }));
  expect(mock(createAuditLog).mock.calls.every((c) => c[0].userName === "t@x.com")).toBe(true);
  expect(createAuditLog).toHaveBeenCalled();
});

// WF-3b: a centre leader completes a wrap-up (register included) after the tutor's window has closed.
it("a supervisor or centre admin of the same centre may mark the register; another tutor, another centre or a student may not", async () => {
  const body = { sessionId: "s1", attendanceRecords: [{ studentId: "b", status: "PRESENT" }] };
  for (const role of ["CENTER_SUPERVISOR", "CENTER_ADMIN"]) {
    mock(auth).mockResolvedValue({ user: { id: "sup", name: "Sup", role, centerId: "c1" } });
    expect((await POST(post(body))).status).toBe(200);
  }
  for (const user of [
    { id: "t2", role: "TEACHER", centerId: "c1" },
    { id: "sup", role: "CENTER_SUPERVISOR", centerId: "c2" },
    { id: "a", role: "STUDENT", centerId: "c1" },
  ]) {
    mock(auth).mockResolvedValue({ user: { name: "X", ...user } });
    expect((await POST(post(body))).status).toBe(403);
  }
});

// WF-6: an absence marked while the session is LIVE gets its catch-up when the session ends, not now.
it("LIVE session: Absent makes no catch-up yet and counts it as made at the end", async () => {
  mock(prisma.session.findUnique).mockResolvedValue({
    id: "s1", tutorId: "t1", centreId: "c1", status: "LIVE",
    studentEnrollments: [{ studentId: "a", student: { id: "a", name: "Ava" } }],
  });
  const data = await (await POST(post({ sessionId: "s1", attendanceRecords: [{ studentId: "a", status: "ABSENT" }] }))).json();
  expect(ensureCatchUpForAbsence).not.toHaveBeenCalled();
  expect(data.results.catchUpsAtEnd).toBe(1);
});

it("AUD-security-9 (B-L1): every audit row the register writes carries the client IP", async () => {
  mock(ensureCatchUpForAbsence).mockResolvedValue({ id: "cu1", status: "PENDING" });
  mock(withdrawCatchUpForAttendance).mockResolvedValue({ id: "cu2", status: "PENDING", studentId: "b", sessionId: "s1" });
  await POST(post({ sessionId: "s1", attendanceRecords: [{ studentId: "a", status: "ABSENT" }, { studentId: "b", status: "PRESENT" }] }));
  const calls = mock(createAuditLog).mock.calls;
  expect(calls.length).toBe(4);
  for (const [row] of calls) expect(row.ipAddress).toBe("10.0.0.7");
});
