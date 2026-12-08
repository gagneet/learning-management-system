// @featuretrace:session-report — WF-3f: session reports: built from the wrap-up, held for review, released to the family.
// Layer: test
// Data flow: tests → lib/tutoring/session-report.ts, session-report-db.ts, PATCH /api/academic/session-reports/[id],
//            PUT /api/academic/centre-settings/session-reports, lib/email.ts (centre-scoped)
// Related: lib/tutoring/session-report.ts
//          lib/tutoring/session-report-db.ts
//          app/api/academic/session-reports/[id]/route.ts
import type { Mock } from "vitest";
import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { buildReportBody, parseReviewReportsInput, readReportBody, readReviewReports } from "@/lib/tutoring/session-report";
import { notifyReleased, ReportReleasedError, saveReports } from "@/lib/tutoring/session-report-db";
import { PATCH } from "@/app/api/academic/session-reports/[id]/route";
import { PUT as putReview } from "@/app/api/academic/centre-settings/session-reports/route";
import SessionReportView from "@/components/tutoring/SessionReportView";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn().mockResolvedValue(true) }));
vi.mock("@/lib/academic/route-helpers", () => ({ centreTimezone: vi.fn().mockResolvedValue("Australia/Sydney"), tenancyErrorResponse: () => null }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    sessionReport: { findUnique: vi.fn(), findMany: vi.fn(), updateMany: vi.fn() },
    notification: { create: vi.fn() },
    center: { findUnique: vi.fn(), update: vi.fn() },
  },
}));

const db = prisma as unknown as {
  sessionReport: Record<"findUnique" | "findMany" | "updateMany", Mock>;
  notification: Record<"create", Mock>;
  center: Record<"findUnique" | "update", Mock>;
};
const as = (role: string, id = "u1", centerId = "c1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId, name: "U" } });
const patch = (body: unknown, id = "r1") =>
  PATCH(new NextRequest(`http://x/api/academic/session-reports/${id}`, { method: "PATCH", body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });

const LESSONS = [{ ageLessonId: "L1", title: "Lesson 4: Fractions", done: 3, total: 3, score: 90 }];

beforeEach(() => {
  vi.clearAllMocks();
  as("CENTER_SUPERVISOR");
  db.sessionReport.findUnique.mockResolvedValue({ id: "r1", centreId: "c1", status: "AWAITING_REVIEW", familyNote: "Great work." });
  db.sessionReport.updateMany.mockResolvedValue({ count: 1 });
  db.sessionReport.findMany.mockResolvedValue([]);
});

describe("buildReportBody", () => {
  it("attended: each lesson in plain words with what happens next; stars kept; the Repeat reason never appears", () => {
    const body = buildReportBody({ attendance: "LATE", lessons: LESSONS, outcomes: [{ ageLessonId: "L1", outcome: "REPEAT" }], stars: ["Kept trying"] });
    expect(body).toEqual({
      attended: true,
      attendance: "Arrived late",
      lessons: [{ title: "Lesson 4: Fractions", done: 3, total: 3, score: 90, next: "Goes over this lesson again next time." }],
      stars: ["Kept trying"],
    });
    expect(JSON.stringify(body)).not.toContain("reason");
  });

  it("absent: only the absence (no lessons, no stars)", () => {
    expect(buildReportBody({ attendance: "ABSENT", lessons: LESSONS, outcomes: [], stars: ["Kept trying"] })).toEqual({ attended: false, attendance: "Absent", lessons: [], stars: [] });
  });

  it("reads stored JSON defensively", () => {
    expect(readReportBody(null)).toEqual({ attended: false, attendance: "Not marked", lessons: [], stars: [] });
    expect(readReportBody({ attended: true, attendance: "Attended", lessons: [], stars: ["a", 3] }).stars).toEqual(["a"]);
  });

  it("the view shows the note under the tutor's name, and no XP", () => {
    const html = renderToStaticMarkup(createElement(SessionReportView, { body: buildReportBody({ attendance: "PRESENT", lessons: LESSONS, outcomes: [{ ageLessonId: "L1", outcome: "ADVANCE" }], stars: [] }), familyNote: "Lovely focus.", tutorName: "John Teacher" }));
    expect(html).toContain("Moves on to the next lesson next time.");
    expect(html).toContain("A note from John Teacher");
    expect(html).not.toMatch(/XP/);
  });
});

describe("review setting", () => {
  it("on unless the centre switched it off", () => {
    expect(readReviewReports(null)).toBe(true);
    expect(readReviewReports({ reviewSessionReports: false })).toBe(false);
    expect(parseReviewReportsInput({ reviewSessionReports: "no" })).toMatchObject({ ok: false });
  });

  it("only a centre admin may switch it (not the supervisors who review)", async () => {
    const put = () => putReview(new NextRequest("http://x", { method: "PUT", body: JSON.stringify({ reviewSessionReports: false }) }));
    as("CENTER_SUPERVISOR");
    expect((await put()).status).toBe(403);
    as("CENTER_ADMIN");
    db.center.findUnique.mockResolvedValue({ settings: { other: 1 } });
    expect((await put()).status).toBe(200);
    expect(db.center.update).toHaveBeenCalledWith({ where: { id: "c1" }, data: { settings: { other: 1, reviewSessionReports: false } } });
    expect(auditUpdate).toHaveBeenCalled();
  });
});

describe("saveReports", () => {
  const tx = {
    sessionReport: { findUnique: vi.fn(), create: vi.fn().mockResolvedValue({ id: "r9" }), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
  };
  const run = (review: boolean) =>
    saveReports(tx as unknown as Prisma.TransactionClient, {
      centreId: "c1", review, now: new Date("2026-12-08T07:00:00Z"), byId: "t1",
      reports: [{ enrollmentId: "e1", body: buildReportBody({ attendance: "PRESENT", lessons: [], outcomes: [], stars: [] }), familyNote: "Hi" }],
    });
  beforeEach(() => tx.sessionReport.findUnique.mockResolvedValue(null));

  it("held for review by default; released at once when the centre does not review", async () => {
    expect(await run(true)).toEqual([]);
    expect(tx.sessionReport.create.mock.calls[0][0].data).toMatchObject({ status: "AWAITING_REVIEW", enrollmentId: "e1", centreId: "c1", familyNote: "Hi" });
    tx.sessionReport.findUnique.mockResolvedValue({ id: "r9" });
    expect(await run(false)).toEqual(["r9"]);
    expect(tx.sessionReport.updateMany).toHaveBeenCalledWith({ where: { id: "r9", status: "AWAITING_REVIEW" }, data: expect.objectContaining({ status: "RELEASED", releasedById: "t1" }) });
  });

  it("race: a reviewer released the report meanwhile → throws (the wrap-up rolls back), never un-releases it", async () => {
    tx.sessionReport.findUnique.mockResolvedValue({ id: "r9" });
    tx.sessionReport.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(run(true)).rejects.toBeInstanceOf(ReportReleasedError);
  });
});

describe("PATCH /api/academic/session-reports/[id]", () => {
  it("a supervisor edits the note and releases: audited, the family told", async () => {
    db.sessionReport.findMany.mockResolvedValue([]);
    const res = await patch({ familyNote: "  Edited.  ", release: true });
    expect(res.status).toBe(200);
    expect(db.sessionReport.updateMany).toHaveBeenCalledWith({
      where: { id: "r1", status: "AWAITING_REVIEW" },
      data: { familyNote: "Edited.", status: "RELEASED", releasedAt: expect.any(Date), releasedById: "u1" },
    });
    expect(auditUpdate).toHaveBeenCalledWith("u1", "U", "CENTER_SUPERVISOR", "SessionReport", "r1", expect.anything(), expect.objectContaining({ status: "RELEASED" }), "c1", undefined);
    expect(db.sessionReport.findMany).toHaveBeenCalled(); // notifyReleased
  });

  it("saving the note alone keeps it held", async () => {
    expect((await patch({ familyNote: "" })).status).toBe(200);
    expect(db.sessionReport.updateMany.mock.calls[0][0].data).toEqual({ familyNote: null });
  });

  it("refuses tutors, parents, students; another centre's report is not found; nothing to change → 400", async () => {
    for (const role of ["TEACHER", "PARENT", "STUDENT"]) {
      as(role);
      expect((await patch({ release: true })).status).toBe(403);
    }
    as("CENTER_ADMIN", "a2", "c2");
    expect((await patch({ release: true })).status).toBe(404);
    as("CENTER_ADMIN");
    expect((await patch({})).status).toBe(400);
    expect((await patch({ release: "yes" })).status).toBe(400);
    expect(db.sessionReport.updateMany).not.toHaveBeenCalled();
  });

  it("a released report cannot change; two reviewers releasing at once release once", async () => {
    db.sessionReport.findUnique.mockResolvedValue({ id: "r1", centreId: "c1", status: "RELEASED", familyNote: null });
    expect((await patch({ familyNote: "x" })).status).toBe(409);
    db.sessionReport.findUnique.mockResolvedValue({ id: "r1", centreId: "c1", status: "AWAITING_REVIEW", familyNote: null });
    db.sessionReport.updateMany.mockResolvedValue({ count: 0 });
    expect((await patch({ release: true })).status).toBe(409);
    expect(auditUpdate).not.toHaveBeenCalled();
  });
});

describe("notifyReleased", () => {
  const report = (parent: { id: string; email: string | null; name: string } | null) => ({
    id: "r1", centreId: "c1",
    enrollment: { student: { name: "Mia Chen", parent }, session: { title: "Maths", startTime: new Date("2026-12-08T05:25:00Z") } },
  });

  it("the parent gets an in-app notification and an email with the link", async () => {
    db.sessionReport.findMany.mockResolvedValue([report({ id: "p1", email: "p@x.test", name: "Robert" })]);
    expect(await notifyReleased(["r1"])).toBe(1);
    expect(db.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: "p1", type: "SESSION_REPORT_READY", link: "/dashboard/parent/reports/r1" }),
    });
    expect((sendEmail as Mock).mock.calls[0][0]).toMatchObject({ to: "p@x.test", subject: "Mia Chen's session report: Maths" });
  });

  it("no parent → nobody told; a failure never throws", async () => {
    db.sessionReport.findMany.mockResolvedValue([report(null)]);
    expect(await notifyReleased(["r1"])).toBe(0);
    db.sessionReport.findMany.mockRejectedValue(new Error("db down"));
    expect(await notifyReleased(["r1"])).toBe(0);
    expect(await notifyReleased([])).toBe(0);
  });
});
