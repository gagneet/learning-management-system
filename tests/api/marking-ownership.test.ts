// @featuretrace:marking-ownership — One owner per item to mark (WF-11): routing rule, claims, the rubric by strand, auto-marked items.
// Layer: test
// Data flow: pure rules (lib/marking/ownership.ts) + claim / marks routes with mocked auth and DB (centre-scoped)
// Related: lib/marking/ownership.ts
//          lib/marking/ownership-db.ts
//          app/api/v1/marking-queue/claim/route.ts
//          app/api/v1/marking-queue/marks/route.ts
//          lib/marking/rubrics.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { claimHolder, claimsOnOpen, markOwner, roleMayMark, visibleTo, type Claim } from "@/lib/marking/ownership";
import { lessonStrand, rubricFor, validateRubricMark } from "@/lib/marking/rubrics";
import { auth as authFn } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveMark as saveMarkFn, findSource as findSourceFn } from "@/lib/marking/load";
import { tutorMarkSource as tutorMarkSourceFn } from "@/lib/marking/tutor-load";
import { claimItem, flagForModeration, markBlock } from "@/lib/marking/ownership-db";
import { POST as claimPOST } from "@/app/api/v1/marking-queue/claim/route";
import { POST as marksPOST } from "@/app/api/v1/marking-queue/marks/route";
import { POST as flagPOST } from "@/app/api/v1/marking-queue/flag/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));
vi.mock("@/lib/marking/load", () => ({ saveMark: vi.fn(), findSource: vi.fn() }));
vi.mock("@/lib/marking/tutor-load", () => ({ tutorMarkSource: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { count: vi.fn() },
    workMark: { findUnique: vi.fn(), create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
  },
}));

const db = prisma as unknown as { user: { count: Mock }; workMark: Record<"findUnique" | "create" | "updateMany" | "deleteMany", Mock> };
const auth = authFn as unknown as Mock;
beforeEach(() => vi.clearAllMocks());

describe("who owns an item (the simple rule)", () => {
  it("positive: paper and promotion tests go to the assessor; online lessons and homework to the tutor", () => {
    expect(markOwner({ kind: "PAPER", flagged: false }, true)).toBe("ASSESSOR");
    expect(markOwner({ kind: "PROMOTION", flagged: false }, true)).toBe("ASSESSOR");
    expect(markOwner({ kind: "LESSON", flagged: false }, true)).toBe("TUTOR");
    expect(markOwner({ kind: "HOMEWORK", flagged: false }, true)).toBe("TUTOR");
  });
  it("positive: anything flagged for moderation goes to the assessor", () => {
    expect(markOwner({ kind: "LESSON", flagged: true }, true)).toBe("ASSESSOR");
    expect(markOwner({ kind: "HOMEWORK", flagged: true }, true)).toBe("ASSESSOR");
  });
  it("positive: a centre with no assessor sends everything to the tutor", () => {
    for (const kind of ["PAPER", "PROMOTION", "LESSON", "HOMEWORK"] as const) {
      expect(markOwner({ kind, flagged: true }, false), kind).toBe("TUTOR");
    }
  });
  it("the owner role marks; leaders may mark either; nobody else", () => {
    expect(roleMayMark("TEACHER", "TUTOR")).toBe(true);
    expect(roleMayMark("TEACHER", "ASSESSOR")).toBe(false);
    expect(roleMayMark("ASSESSOR", "ASSESSOR")).toBe(true);
    expect(roleMayMark("ASSESSOR", "TUTOR")).toBe(false);
    for (const r of ["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"]) expect(roleMayMark(r, "TUTOR") && roleMayMark(r, "ASSESSOR"), r).toBe(true);
    expect(roleMayMark("STUDENT", "TUTOR")).toBe(false);
    expect(roleMayMark("PARENT", "ASSESSOR")).toBe(false);
  });
  it("an assessor sees only the assessor's items; leaders see everything", () => {
    expect(visibleTo("ASSESSOR", "TUTOR")).toBe(false);
    expect(visibleTo("ASSESSOR", "ASSESSOR")).toBe(true);
    expect(visibleTo("CENTER_SUPERVISOR", "TUTOR")).toBe(true);
  });
  it("opening claims only for the owning role (leaders claim when they save)", () => {
    expect(claimsOnOpen("TEACHER", "TUTOR")).toBe(true);
    expect(claimsOnOpen("ASSESSOR", "ASSESSOR")).toBe(true);
    expect(claimsOnOpen("CENTER_ADMIN", "ASSESSOR")).toBe(false);
  });
});

describe("claims", () => {
  const tutorDraft: Claim = { markerId: "t1", markerName: "John Teacher", markerRole: "TEACHER" };
  it("a draft by someone else holds the item", () => {
    expect(claimHolder(tutorDraft, "TUTOR", "t2")).toEqual(tutorDraft);
  });
  it("your own draft does not block you; no draft holds nothing", () => {
    expect(claimHolder(tutorDraft, "TUTOR", "t1")).toBeNull();
    expect(claimHolder(null, "TUTOR", "t1")).toBeNull();
  });
  it("edge: item reassigned after a draft exists — a draft by a role that lost the item no longer holds it", () => {
    expect(claimHolder(tutorDraft, "ASSESSOR", "a1")).toBeNull();
  });
  it("OPS-10: a draft sent to moderation holds nothing, so a second assessor can moderate it", () => {
    const flagged: Claim = { markerId: "a1", markerName: "Asha", markerRole: "ASSESSOR", moderation: true };
    expect(claimHolder(flagged, "ASSESSOR", "a2")).toBeNull();
    // negative: an unflagged draft by another assessor still holds it
    expect(claimHolder({ ...flagged, moderation: false }, "ASSESSOR", "a2")).toEqual({ ...flagged, moderation: false });
  });
});

describe("rubric follows the lesson's strand, else the subject", () => {
  it("reading comprehension in English gets Reading, not Writing", () => {
    expect(rubricFor("ENGLISH", "Reading comprehension")).toEqual(rubricFor("READING"));
    expect(rubricFor("ENGLISH", lessonStrand({ strandArea: null, title: "Comprehension: The Lost Kite" }))).toEqual(rubricFor("READING"));
    expect(rubricFor("ENGLISH", null)).toEqual(rubricFor("WRITING"));
  });
  it("a strand that names no rubric falls back to the subject", () => {
    expect(rubricFor("MATHEMATICS", "Number and Algebra")).toEqual(rubricFor("MATHEMATICS"));
    expect(lessonStrand({ strandArea: "Language", title: "Reading graphs" })).toBe("Language");
    expect(lessonStrand({ strandArea: null, title: "Reading graphs" })).toBeNull();
  });
});

describe("an auto-marked item asks only for a score check and feedback", () => {
  const criteria = rubricFor("MATHEMATICS").map((c) => c.name);
  const auto = { score: 8, max: 10 };
  it("positive: an unscored rubric releases the auto score", () => {
    expect(validateRubricMark({ scores: [null, null, null, null], feedback: "Good. Next: fractions.", criteria, release: true, auto })).toEqual({
      ok: true,
      value: { scores: [null, null, null, null], total: 8, max: 10, feedback: "Good. Next: fractions." },
    });
  });
  it("negative: feedback is still needed; a half-scored rubric is refused", () => {
    expect(validateRubricMark({ scores: [null, null, null, null], feedback: " ", criteria, release: true, auto }).ok).toBe(false);
    expect(validateRubricMark({ scores: [2, null, null, null], feedback: "x", criteria, release: true, auto }).ok).toBe(false);
  });
  it("edge: a full rubric on an auto-marked item still counts as the rubric", () => {
    const v = validateRubricMark({ scores: [4, 3, 3, 2], feedback: "x", criteria, release: true, auto });
    expect(v.ok && v.value.total).toBe(12);
  });
});

describe("markBlock and claimItem (DB side)", () => {
  const draftBy = (markerId: string, role: string, moderation = false) => ({
    centreId: "c1", status: "DRAFT", moderation, markerId, marker: { name: markerId === "t1" ? "John Teacher" : "Asha", role },
  });
  it("negative: a tutor cannot mark an assessor-owned item (paper, centre with an assessor)", async () => {
    db.user.count.mockResolvedValue(1);
    db.workMark.findUnique.mockResolvedValue(null);
    expect(await markBlock({ id: "t1", role: "TEACHER" }, "PAPER", "p1", "c1")).toEqual({ status: 403, error: "An assessor marks this work at your centre." });
  });
  it("positive: centre with no assessor — the tutor may mark paper", async () => {
    db.user.count.mockResolvedValue(0);
    db.workMark.findUnique.mockResolvedValue(null);
    expect(await markBlock({ id: "t1", role: "TEACHER" }, "PAPER", "p1", "c1")).toBeNull();
  });
  it("negative: held by another tutor → 409 Being marked by", async () => {
    db.user.count.mockResolvedValue(1);
    db.workMark.findUnique.mockResolvedValue(draftBy("t1", "TEACHER"));
    expect(await markBlock({ id: "t2", role: "TEACHER" }, "LESSON", "l1", "c1")).toEqual({ status: 409, error: "Being marked by John Teacher.", markerName: "John Teacher" });
  });
  it("edge: a flagged lesson moves to the assessor", async () => {
    db.user.count.mockResolvedValue(1);
    db.workMark.findUnique.mockResolvedValue(draftBy("a1", "ASSESSOR", true));
    expect((await markBlock({ id: "t1", role: "TEACHER" }, "LESSON", "l1", "c1"))?.status).toBe(403);
    expect(await markBlock({ id: "a1", role: "ASSESSOR" }, "LESSON", "l1", "c1")).toBeNull();
  });
  it("positive: opening an unclaimed item saves an empty draft for the opener", async () => {
    db.user.count.mockResolvedValue(1);
    db.workMark.findUnique.mockResolvedValue(null);
    db.workMark.create.mockResolvedValue({ id: "m1" });
    const r = await claimItem({ user: { id: "t1", role: "TEACHER" }, centreId: "c1", kind: "LESSON", itemId: "l1", studentId: "s1", submittedAt: null });
    expect(r).toEqual({ ok: true, claimed: true });
    expect(db.workMark.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ centreId: "c1", kind: "LESSON", itemId: "l1", markerId: "t1", status: "DRAFT" }) }));
  });
  it("edge: reassigned after a draft exists — the new owner takes the stale draft over", async () => {
    db.user.count.mockResolvedValue(1); // the centre gained an assessor after the tutor opened the paper
    db.workMark.findUnique.mockResolvedValue(draftBy("t1", "TEACHER"));
    db.workMark.updateMany.mockResolvedValue({ count: 1 });
    const r = await claimItem({ user: { id: "a1", role: "ASSESSOR" }, centreId: "c1", kind: "PAPER", itemId: "p1", studentId: "s1", submittedAt: null });
    expect(r).toEqual({ ok: true, claimed: true });
    expect(db.workMark.updateMany).toHaveBeenCalledWith({ where: { kind: "PAPER", itemId: "p1", status: "DRAFT", markerId: "t1" }, data: { markerId: "a1" } });
  });
  it("negative: two openers racing on create — the loser is told someone else has it", async () => {
    db.user.count.mockResolvedValue(1);
    db.workMark.findUnique.mockResolvedValue(null);
    db.workMark.create.mockRejectedValue(Object.assign(new Error("unique"), { code: "P2002" }));
    const r = await claimItem({ user: { id: "t2", role: "TEACHER" }, centreId: "c1", kind: "LESSON", itemId: "l1", studentId: "s1", submittedAt: null });
    expect(r).toMatchObject({ ok: false, status: 409 });
  });
  it("OPS-10: a second assessor opening a flagged draft by another assessor may mark it, and opening leaves the first marker's draft as it is", async () => {
    db.user.count.mockResolvedValue(1);
    db.workMark.findUnique.mockResolvedValue(draftBy("a1", "ASSESSOR", true));
    expect(await markBlock({ id: "a2", role: "ASSESSOR" }, "PAPER", "p1", "c1")).toBeNull();
    expect(await claimItem({ user: { id: "a2", role: "ASSESSOR" }, centreId: "c1", kind: "PAPER", itemId: "p1", studentId: "s1", submittedAt: null })).toEqual({ ok: true, claimed: false });
    expect(db.workMark.updateMany).not.toHaveBeenCalled();
  });
  it("OPS-10 edge: a released mark sent to moderation stays released (nobody re-marks it)", async () => {
    db.user.count.mockResolvedValue(1);
    db.workMark.findUnique.mockResolvedValue({ ...draftBy("a1", "ASSESSOR", true), status: "RELEASED" });
    expect(await claimItem({ user: { id: "a2", role: "ASSESSOR" }, centreId: "c1", kind: "PAPER", itemId: "p1", studentId: "s1", submittedAt: null })).toMatchObject({ ok: false, status: 409 });
  });
  it("edge: a leader opening does not claim", async () => {
    db.user.count.mockResolvedValue(1);
    db.workMark.findUnique.mockResolvedValue(null);
    expect(await claimItem({ user: { id: "x", role: "CENTER_ADMIN" }, centreId: "c1", kind: "PAPER", itemId: "p1", studentId: "s1", submittedAt: null })).toEqual({ ok: true, claimed: false });
    expect(db.workMark.create).not.toHaveBeenCalled();
  });
});

describe("POST /api/v1/marking-queue/claim", () => {
  const post = (body: unknown) => claimPOST(new NextRequest("http://x/api/v1/marking-queue/claim", { method: "POST", body: JSON.stringify(body) }));
  const findSource = findSourceFn as unknown as Mock;
  const tutorMarkSource = tutorMarkSourceFn as unknown as Mock;
  it("401 signed out; 403 for a student; 400 for a bad kind or a centreId in the body", async () => {
    auth.mockResolvedValueOnce(null);
    expect((await post({ kind: "LESSON", itemId: "l1" })).status).toBe(401);
    auth.mockResolvedValueOnce({ user: { id: "s", role: "STUDENT", centerId: "c1" } });
    expect((await post({ kind: "LESSON", itemId: "l1" })).status).toBe(403);
    auth.mockResolvedValueOnce({ user: { id: "t1", role: "TEACHER", centerId: "c1" } });
    expect((await post({ kind: "INVOICE", itemId: "l1" })).status).toBe(400);
    auth.mockResolvedValueOnce({ user: { id: "t1", role: "TEACHER", centerId: "c1" } });
    expect((await post({ kind: "LESSON", itemId: "l1", centreId: "evil" })).status).toBe(400);
  });
  it("404 when the item is not this tutor's to mark (another tutor's, another centre's)", async () => {
    tutorMarkSource.mockResolvedValueOnce(null);
    auth.mockResolvedValueOnce({ user: { id: "t1", role: "TEACHER", centerId: "c1" } });
    expect((await post({ kind: "LESSON", itemId: "l1" })).status).toBe(404);
    expect(tutorMarkSource).toHaveBeenCalledWith("t1", "c1", "LESSON", "l1");
  });
  it("409 Being marked by someone else; 200 and an audit row when the claim is taken", async () => {
    tutorMarkSource.mockResolvedValue({ studentId: "s1", submittedAt: null, done: false });
    db.user.count.mockResolvedValue(1);
    db.workMark.findUnique.mockResolvedValueOnce({ centreId: "c1", status: "DRAFT", moderation: false, markerId: "t2", marker: { name: "Priya", role: "TEACHER" } });
    auth.mockResolvedValueOnce({ user: { id: "t1", role: "TEACHER", centerId: "c1" } });
    const held = await post({ kind: "LESSON", itemId: "l1" });
    expect(held.status).toBe(409);
    expect(await held.json()).toEqual({ error: "Being marked by Priya.", markerName: "Priya" });

    db.workMark.findUnique.mockResolvedValueOnce(null);
    db.workMark.create.mockResolvedValueOnce({ id: "m1" });
    auth.mockResolvedValueOnce({ user: { id: "t1", name: "John", role: "TEACHER", centerId: "c1" } });
    const ok = await post({ kind: "LESSON", itemId: "l1" });
    expect(ok.status).toBe(200);
    const { createAuditLog } = (await import("@/lib/audit")) as unknown as { createAuditLog: Mock };
    expect(createAuditLog).toHaveBeenCalledWith(expect.objectContaining({ resourceType: "WorkMark", centreId: "c1" }));
  });
  it("an assessor's claim is checked against the centre's queue (findSource), never another centre", async () => {
    findSource.mockResolvedValueOnce(null);
    auth.mockResolvedValueOnce({ user: { id: "a1", role: "ASSESSOR", centerId: "c1" } });
    expect((await post({ kind: "PAPER", itemId: "p9" })).status).toBe(404);
    expect(findSource).toHaveBeenCalledWith("PAPER", "p9", "c1");
  });
  it("409 when the work is already marked", async () => {
    findSource.mockResolvedValueOnce({ studentId: "s1", submittedAt: null, done: true });
    auth.mockResolvedValueOnce({ user: { id: "a1", role: "ASSESSOR", centerId: "c1" } });
    expect((await post({ kind: "PAPER", itemId: "p1" })).status).toBe(409);
  });
});

describe("POST /api/v1/marking-queue/marks — ownership", () => {
  const post = (body: unknown) => marksPOST(new NextRequest("http://x/api/v1/marking-queue/marks", { method: "POST", body: JSON.stringify(body) }));
  const saveMark = saveMarkFn as unknown as Mock;
  const good = { kind: "LESSON", itemId: "l1", subject: "MATHEMATICS", scores: [null, null, null, null], feedback: "Checked.", moderation: false, release: true };
  it("passes the marker's role and lets an unscored rubric through to saveMark (auto-marked work)", async () => {
    saveMark.mockResolvedValueOnce({ ok: true, markId: "m1", released: true, total: 8, max: 10 });
    auth.mockResolvedValueOnce({ user: { id: "a1", name: "Asha", role: "ASSESSOR", centerId: "c1" } });
    expect((await post(good)).status).toBe(200);
    expect(saveMark).toHaveBeenLastCalledWith(expect.objectContaining({ markerRole: "ASSESSOR", centreId: "c1" }));
  });
  it("negative: an assessor releasing a tutor-owned item → 403; a held item → 409", async () => {
    saveMark.mockResolvedValueOnce({ ok: false, reason: "not_owner", error: "The tutor checks this work." });
    auth.mockResolvedValueOnce({ user: { id: "a1", role: "ASSESSOR", centerId: "c1" } });
    expect((await post(good)).status).toBe(403);
    saveMark.mockResolvedValueOnce({ ok: false, reason: "claimed", error: "Being marked by John Teacher." });
    auth.mockResolvedValueOnce({ user: { id: "a1", role: "ASSESSOR", centerId: "c1" } });
    const res = await post(good);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "Being marked by John Teacher." });
  });
});

describe("markBlock with no record yet (review on #110)", () => {
  it("checks the owner without looking for a draft", async () => {
    db.user.count.mockResolvedValue(1);
    expect(await markBlock({ id: "a1", role: "ASSESSOR" }, "LESSON", null, "c1")).toEqual({ status: 403, error: "The tutor checks this work." });
    expect(await markBlock({ id: "t1", role: "TEACHER" }, "LESSON", null, "c1")).toBeNull();
    expect(db.workMark.findUnique).not.toHaveBeenCalled();
  });
});

describe("OPS-10: a tutor sends their own item to the assessor (flagForModeration + POST /api/v1/marking-queue/flag)", () => {
  const tutor = { user: { id: "t1", name: "John Teacher", role: "TEACHER", centerId: "c1" } };
  const post = (body: unknown) => flagPOST(new NextRequest("http://x/api/v1/marking-queue/flag", { method: "POST", body: JSON.stringify(body) }));
  const src = { studentId: "s1", submittedAt: null, subject: null, strand: null, auto: null, done: false };
  it("positive: the tutor's own open draft becomes a flagged draft; with no draft one is created", async () => {
    db.user.count.mockResolvedValue(1);
    db.workMark.findUnique.mockResolvedValue({ centreId: "c1", status: "DRAFT", moderation: false, markerId: "t1", marker: { name: "John Teacher", role: "TEACHER" } });
    db.workMark.updateMany.mockResolvedValue({ count: 1 });
    expect(await flagForModeration({ user: { id: "t1", role: "TEACHER" }, centreId: "c1", kind: "LESSON", itemId: "l1", studentId: "s1", submittedAt: null })).toEqual({ ok: true, claimed: true });
    expect(db.workMark.updateMany).toHaveBeenCalledWith({ where: { kind: "LESSON", itemId: "l1", status: "DRAFT" }, data: { moderation: true, markerId: "t1" } });
    db.workMark.findUnique.mockResolvedValue(null);
    db.workMark.create.mockResolvedValue({ id: "m1" });
    await flagForModeration({ user: { id: "t1", role: "TEACHER" }, centreId: "c1", kind: "HOMEWORK", itemId: "h1", studentId: "s1", submittedAt: null });
    expect(db.workMark.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ kind: "HOMEWORK", itemId: "h1", markerId: "t1", status: "DRAFT", moderation: true }) }));
  });
  it("negative: held by another tutor, or already released", async () => {
    db.user.count.mockResolvedValue(1);
    db.workMark.findUnique.mockResolvedValue({ centreId: "c1", status: "DRAFT", moderation: false, markerId: "t2", marker: { name: "Tom", role: "TEACHER" } });
    expect(await flagForModeration({ user: { id: "t1", role: "TEACHER" }, centreId: "c1", kind: "LESSON", itemId: "l1", studentId: "s1", submittedAt: null })).toMatchObject({ ok: false, status: 409 });
    db.workMark.findUnique.mockResolvedValue({ centreId: "c1", status: "RELEASED", moderation: false, markerId: "t1", marker: { name: "John Teacher", role: "TEACHER" } });
    expect(await flagForModeration({ user: { id: "t1", role: "TEACHER" }, centreId: "c1", kind: "LESSON", itemId: "l1", studentId: "s1", submittedAt: null })).toMatchObject({ ok: false, status: 409 });
  });
  it("route: tutors only, their own lesson or homework, only when the centre has an assessor; audited", async () => {
    auth.mockResolvedValue(null);
    expect((await post({ kind: "LESSON", itemId: "l1" })).status).toBe(401);
    auth.mockResolvedValue({ user: { ...tutor.user, role: "ASSESSOR" } });
    expect((await post({ kind: "LESSON", itemId: "l1" })).status).toBe(403);
    auth.mockResolvedValue(tutor);
    expect((await post({ kind: "PAPER", itemId: "p1" })).status).toBe(400);
    expect((await post({ kind: "LESSON", itemId: "l1", centreId: "c1" })).status).toBe(400);
    (tutorMarkSourceFn as unknown as Mock).mockResolvedValue(null);
    expect((await post({ kind: "LESSON", itemId: "l1" })).status).toBe(404);
    (tutorMarkSourceFn as unknown as Mock).mockResolvedValue(src);
    db.user.count.mockResolvedValue(0);
    expect((await post({ kind: "LESSON", itemId: "l1" })).status).toBe(409);
    db.user.count.mockResolvedValue(1);
    db.workMark.findUnique.mockResolvedValue(null);
    db.workMark.create.mockResolvedValue({ id: "m1" });
    const res = await post({ kind: "LESSON", itemId: "l1" });
    expect(res.status).toBe(200);
    const { createAuditLog } = await import("@/lib/audit");
    expect(createAuditLog).toHaveBeenCalledWith(expect.objectContaining({ resourceType: "WorkMark", centreId: "c1", afterState: expect.objectContaining({ moderation: true }) }));
  });
});
