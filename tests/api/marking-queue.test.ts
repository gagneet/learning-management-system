// @featuretrace:assessor-queue — The Assessor role and its marking queue: who may see it, how it sorts, rubric totals, release.
// Layer: test
// Related: lib/marking/queue.ts
//          lib/marking/rubrics.ts
//          app/api/v1/marking-queue/route.ts
//          app/api/v1/marking-queue/marks/route.ts
//          lib/rbac.ts
//          lib/navigation.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { ageLabel, isPastSla, median, queueKpis, sortQueue, typeCounts, type QueueItem } from "@/lib/marking/queue";
import { rubricFor, validateRubricMark } from "@/lib/marking/rubrics";
import { hasPermission, Permissions } from "@/lib/rbac";
import { crumbsFor, roleHome, roleLabel, shellFor } from "@/lib/navigation";
import { paperActor } from "@/lib/tutoring/paper";
import { auth as authFn } from "@/lib/auth";
import { loadQueue as loadQueueFn, saveMark as saveMarkFn } from "@/lib/marking/load";
import { GET } from "@/app/api/v1/marking-queue/route";
import { POST } from "@/app/api/v1/marking-queue/marks/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/marking/load", () => ({ loadQueue: vi.fn(async () => []), loadTurnaround: vi.fn(async () => ({ turnaroundHours: [], markedThisWeek: 0 })), saveMark: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));

const NOW = new Date("2026-12-02T10:00:00Z");
const h = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000);
const item = (id: string, hours: number, type: QueueItem["type"] = "Paper"): QueueItem => ({
  kind: type === "Paper" ? "PAPER" : type === "Test" ? "PROMOTION" : "LESSON",
  id, type, studentId: `s-${id}`, studentName: `Student ${id}`, title: `Task ${id}`, meta: "", subject: "Writing",
  submittedAt: h(hours), tutorName: "Priya Sharma",
});

describe("ASSESSOR role", () => {
  const session = (role: string) => ({ user: { id: "u1", role, centerId: "c1" } });
  it("can view the queue, release marks and moderate; teachers and students cannot moderate", () => {
    expect(hasPermission(session("ASSESSOR"), Permissions.MARKING_QUEUE_VIEW)).toBe(true);
    expect(hasPermission(session("ASSESSOR"), Permissions.MARK_RELEASE)).toBe(true);
    expect(hasPermission(session("ASSESSOR"), Permissions.MARK_MODERATE)).toBe(true);
    expect(hasPermission(session("TEACHER"), Permissions.MARK_MODERATE)).toBe(false);
    expect(hasPermission(session("STUDENT"), Permissions.MARKING_QUEUE_VIEW)).toBe(false);
    expect(hasPermission(session("ASSESSOR"), Permissions.FINANCE_INVOICE_VIEW)).toBe(false);
  });
  it("has a home, a label, the staff shell and a trail", () => {
    expect(roleHome("ASSESSOR")).toBe("/dashboard/assessor");
    expect(roleLabel("ASSESSOR")).toBe("Assessor");
    expect(shellFor("ASSESSOR")).toBe("staff");
    expect(crumbsFor("/dashboard/assessor", "ASSESSOR", {}).map((c) => c.label)).toEqual(["Home"]);
  });
  it("counts as staff for paper work in its own centre only", () => {
    const e = { id: "e", centreId: "c1", studentId: "s", sessionId: "x", session: { tutorId: "t", status: "LIVE" }, student: { parentId: null } };
    expect(paperActor({ id: "a", role: "ASSESSOR", centerId: "c1" }, e)).toBe("staff");
    expect(paperActor({ id: "a", role: "ASSESSOR", centerId: "c2" }, e)).toBeNull();
  });
});

describe("queue order and labels", () => {
  it("oldest first (longest wait at the top)", () => {
    expect(sortQueue([item("a", 3), item("b", 50), item("c", 20)]).map((i) => i.id)).toEqual(["b", "c", "a"]);
  });
  it("age reads as hours under a day, then days and hours", () => {
    expect(ageLabel(h(6), NOW)).toBe("6h");
    expect(ageLabel(h(22), NOW)).toBe("22h");
    expect(ageLabel(h(50), NOW)).toBe("2d 2h");
    expect(ageLabel(h(0.2), NOW)).toBe("<1h");
  });
  it("past the 48 h SLA", () => {
    expect(isPastSla(h(47), NOW)).toBe(false);
    expect(isPastSla(h(49), NOW)).toBe(true);
  });
  it("counts by type for the filter pills", () => {
    expect(typeCounts([item("a", 1), item("b", 1, "Online"), item("c", 1, "Test"), item("d", 1)])).toEqual({ All: 4, Paper: 2, Online: 1, Test: 1 });
  });
  it("KPIs: waiting, past SLA, median turnaround, marked this week", () => {
    const k = queueKpis([item("a", 60), item("b", 10)], { turnaroundHours: [10, 30, 20], markedThisWeek: 7 }, NOW);
    expect(k).toEqual({ waiting: 2, pastSla: 1, medianTurnaroundHours: 20, markedThisWeek: 7 });
    expect(median([])).toBeNull();
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
});

describe("rubrics", () => {
  it("picks four 0–4 criteria by subject, with a general fallback", () => {
    const w = rubricFor("Writing");
    expect(w.map((c) => c.name)).toEqual(["Position & purpose", "Reasons & evidence", "Structure", "Language & conventions"]);
    expect(rubricFor("NUMERACY")).toHaveLength(4);
    expect(rubricFor(undefined)).toHaveLength(4);
  });
  it("validates a mark: every criterion scored 0–4, feedback required to release", () => {
    const crit = rubricFor("Writing").map((c) => c.name);
    const ok = validateRubricMark({ scores: [3, 2, 1, 3], feedback: "Clear stance. Next: add a second reason.", criteria: crit, release: true });
    expect(ok).toEqual({ ok: true, value: { scores: [3, 2, 1, 3], total: 9, max: 16, feedback: "Clear stance. Next: add a second reason." } });
    expect(validateRubricMark({ scores: [3, 2, 5, 3], feedback: "x", criteria: crit, release: false }).ok).toBe(false);
    expect(validateRubricMark({ scores: [3, 2, 1], feedback: "x", criteria: crit, release: false }).ok).toBe(false);
    expect(validateRubricMark({ scores: [3, 2, 1, 3], feedback: "  ", criteria: crit, release: true }).ok).toBe(false);
    // A draft may be incomplete (null = not scored yet) and have no feedback.
    expect(validateRubricMark({ scores: [3, null, null, null], feedback: "", criteria: crit, release: false }).ok).toBe(true);
    expect(validateRubricMark({ scores: [3, null, 1, 3], feedback: "x", criteria: crit, release: true }).ok).toBe(false);
  });
});

describe("GET /api/v1/marking-queue", () => {
  const auth = authFn as unknown as Mock;
  const get = () => GET(new NextRequest("http://x/api/v1/marking-queue?type=Paper"));
  it("401 signed out, 403 for teachers, students and parents", async () => {
    auth.mockResolvedValueOnce(null);
    expect((await get()).status).toBe(401);
    for (const role of ["TEACHER", "STUDENT", "PARENT", "FINANCE_ADMIN"]) {
      auth.mockResolvedValueOnce({ user: { id: "u", role, centerId: "c1" } });
      expect((await get()).status, role).toBe(403);
    }
  });
  it("200 for an assessor, scoped to their centre and the filter", async () => {
    const loadQueue = loadQueueFn as unknown as Mock;
    auth.mockResolvedValueOnce({ user: { id: "u", role: "ASSESSOR", centerId: "c1" } });
    const res = await get();
    expect(res.status).toBe(200);
    expect(loadQueue).toHaveBeenCalledWith("c1", "ASSESSOR");
    const body = await res.json();
    expect(body).toMatchObject({ items: [], counts: { All: 0 }, kpis: { waiting: 0 } });
  });
});

describe("POST /api/v1/marking-queue/marks", () => {
  const auth = authFn as unknown as Mock;
  const post = (body: unknown) => POST(new NextRequest("http://x/api/v1/marking-queue/marks", { method: "POST", body: JSON.stringify(body) }));
  const good = { kind: "PAPER", itemId: "p1", subject: "Writing", scores: [3, 2, 1, 3], feedback: "Clear stance. Next: a second reason.", moderation: false, release: true };

  it("403 for a teacher, 400 for a bad mark or kind", async () => {
    auth.mockResolvedValueOnce({ user: { id: "u", role: "TEACHER", centerId: "c1" } });
    expect((await post(good)).status).toBe(403);
    auth.mockResolvedValueOnce({ user: { id: "u", role: "ASSESSOR", centerId: "c1" } });
    expect((await post({ ...good, scores: [9, 9, 9, 9] })).status).toBe(400);
    auth.mockResolvedValueOnce({ user: { id: "u", role: "ASSESSOR", centerId: "c1" } });
    expect((await post({ ...good, kind: "INVOICE" })).status).toBe(400);
  });
  it("saves with the session's centre (never the body's) and reports not found as 404", async () => {
    const saveMark = saveMarkFn as unknown as Mock;
    saveMark.mockResolvedValueOnce({ ok: true, markId: "m1", released: true });
    auth.mockResolvedValueOnce({ user: { id: "u", name: "Asha", role: "ASSESSOR", centerId: "c1" } });
    const res = await post({ ...good, centreId: "evil" });
    expect(res.status).toBe(400); // centreId in the body is rejected outright
    auth.mockResolvedValueOnce({ user: { id: "u", name: "Asha", role: "ASSESSOR", centerId: "c1" } });
    expect((await post(good)).status).toBe(200);
    expect(saveMark).toHaveBeenLastCalledWith(expect.objectContaining({ centreId: "c1", markerId: "u", kind: "PAPER", itemId: "p1", total: 9, max: 16, release: true }));
    const { createAuditLog } = (await import("@/lib/audit")) as unknown as { createAuditLog: Mock };
    expect(createAuditLog).toHaveBeenLastCalledWith(expect.objectContaining({ action: "APPROVE", resourceType: "WorkMark", resourceId: "m1", centreId: "c1" }));
    // The work's own subject decides the rubric: a score set that doesn't fit it is refused (review on #89).
    saveMark.mockResolvedValueOnce({ ok: false, reason: "invalid", error: "Score each of the 4 criteria." });
    auth.mockResolvedValueOnce({ user: { id: "u", name: "Asha", role: "ASSESSOR", centerId: "c1" } });
    expect((await post(good)).status).toBe(400);
    saveMark.mockResolvedValueOnce({ ok: false, reason: "already_marked" });
    auth.mockResolvedValueOnce({ user: { id: "u", name: "Asha", role: "ASSESSOR", centerId: "c1" } });
    expect((await post(good)).status).toBe(409);
    saveMark.mockResolvedValueOnce({ ok: false, reason: "not_found" });
    auth.mockResolvedValueOnce({ user: { id: "u", name: "Asha", role: "ASSESSOR", centerId: "c1" } });
    expect((await post(good)).status).toBe(404);
  });
});
