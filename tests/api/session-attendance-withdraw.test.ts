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

// WF-6: one-tap presence on the console writes here, with where the student is.
describe("location (one-tap presence)", () => {
  it("positive: Present with a place stores it", async () => {
    const res = await post([{ studentId: "a", status: "PRESENT", location: "ONLINE" }]);
    expect(res.status).toBe(200);
    const arg = mock(prisma.attendanceRecord.upsert).mock.calls[0][0];
    expect(arg.create.location).toBe("ONLINE");
    expect(arg.update.location).toBe("ONLINE");
  });
  it("negative: an unknown place is refused, nothing written", async () => {
    expect((await post([{ studentId: "a", status: "PRESENT", location: "MOON" }])).status).toBe(400);
    expect(prisma.attendanceRecord.upsert).not.toHaveBeenCalled();
  });
  it("edge: Absent or Excused clears the place; Present without one leaves it as it was", async () => {
    mock(ensureCatchUpForAbsence).mockResolvedValue(null);
    await post([{ studentId: "a", status: "ABSENT", location: "IN_ROOM" }, { studentId: "b", status: "PRESENT" }]);
    const [absent, present] = mock(prisma.attendanceRecord.upsert).mock.calls.map((c) => c[0]);
    expect(absent.update.location).toBeNull();
    expect(present.update.location).toBeUndefined();
  });
});

// WF-6: an absence marked while the session is LIVE gets its catch-up when the session ends.
describe("absence during a live session", () => {
  it("LIVE: no catch-up now (it is made at the end), and the response says so", async () => {
    mock(prisma.session.findUnique).mockResolvedValue({ centreId: "c1", tutorId: "t1", status: "LIVE", studentEnrollments: [{ studentId: "a" }] });
    const data = await (await post([{ studentId: "a", status: "ABSENT" }])).json();
    expect(ensureCatchUpForAbsence).not.toHaveBeenCalled();
    expect(data.catchUpsAtEnd).toBe(1);
  });
  it("after the session (wrap-up): the catch-up is made at once", async () => {
    mock(prisma.session.findUnique).mockResolvedValue({ centreId: "c1", tutorId: "t1", status: "COMPLETED", studentEnrollments: [{ studentId: "a" }] });
    mock(ensureCatchUpForAbsence).mockResolvedValue({ id: "cu1", studentId: "a", status: "PENDING", dueDate: new Date() });
    await post([{ studentId: "a", status: "ABSENT" }]);
    expect(ensureCatchUpForAbsence).toHaveBeenCalledWith("att-a");
  });
});
