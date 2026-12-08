// @featuretrace:tutoring-paper — TC-8: paper work is photographed, tagged to the student, stored privately and marked.
// Layer: test
// Data flow: tests → lib/tutoring/paper.ts, POST /api/academic/paper-work, GET …/[id]/file, PATCH …/[id] (centre-scoped)
// Related: lib/tutoring/paper.ts
//          app/api/academic/paper-work/route.ts
//          app/api/academic/paper-work/[id]/route.ts
//          app/api/academic/paper-work/[id]/file/route.ts
import type { Mock } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import {
  MAX_PAPER_BYTES,
  paperActor,
  paperFilePath,
  paperTag,
  parsePaperTag,
  sniffPaperType,
  validateMark,
} from "@/lib/tutoring/paper";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.from([1, 2, 3, 4]), Buffer.from("WEBPVP8 ")]);
const PDF = Buffer.from("%PDF-1.7\n");

describe("sniffPaperType", () => {
  it("recognises JPEG, PNG, WebP and PDF by their first bytes", () => {
    expect(sniffPaperType(JPEG)).toEqual({ mime: "image/jpeg", ext: "jpg" });
    expect(sniffPaperType(PNG)).toEqual({ mime: "image/png", ext: "png" });
    expect(sniffPaperType(WEBP)).toEqual({ mime: "image/webp", ext: "webp" });
    expect(sniffPaperType(PDF)).toEqual({ mime: "application/pdf", ext: "pdf" });
  });

  it("rejects anything else, whatever it claims to be", () => {
    expect(sniffPaperType(Buffer.from("GIF89a"))).toBeNull();
    expect(sniffPaperType(Buffer.from("<html>"))).toBeNull();
    expect(sniffPaperType(Buffer.from("MZ\x90\x00"))).toBeNull();
    expect(sniffPaperType(Buffer.alloc(0))).toBeNull();
  });
});

describe("paper tags", () => {
  it("round-trips student, exercise and session", () => {
    const tag = paperTag({ studentId: "cmstu1", exerciseId: "cmex1", sessionId: "cmses1" });
    expect(tag).toBe("AE-cmstu1-cmex1-cmses1");
    expect(parsePaperTag(tag)).toEqual({ studentId: "cmstu1", exerciseId: "cmex1", sessionId: "cmses1" });
  });

  it("uses 'none' when there is no exercise, and tolerates spaces and case from scanners", () => {
    expect(paperTag({ studentId: "s1", exerciseId: null, sessionId: "x1" })).toBe("AE-s1-none-x1");
    expect(parsePaperTag("  ae-s1-none-x1 ")).toEqual({ studentId: "s1", exerciseId: null, sessionId: "x1" });
    expect(parsePaperTag("AE-S1-NONE-X1")).toEqual({ studentId: "s1", exerciseId: null, sessionId: "x1" });
  });

  it("rejects anything that isn't a tag", () => {
    for (const bad of ["", "AE-s1-x1", "XX-s1-none-x1", "AE-s1-none-x1-extra", "AE-../-none-x1", "AE-s 1-none-x1"]) {
      expect(parsePaperTag(bad)).toBeNull();
    }
  });
});

describe("paperFilePath", () => {
  it("keeps every file in its centre's folder under UPLOAD_DIR", () => {
    expect(paperFilePath("/srv/up", "c1/abc.jpg")).toBe(path.join("/srv/up", "paper", "c1", "abc.jpg"));
  });

  it("refuses keys that would escape the folder", () => {
    expect(() => paperFilePath("/srv/up", "../etc/passwd")).toThrow();
    expect(() => paperFilePath("/srv/up", "c1/../../x")).toThrow();
  });
});

describe("validateMark", () => {
  it("accepts a score within the maximum and optional feedback", () => {
    expect(validateMark({ score: 7, maxScore: 10, feedback: "Good" })).toEqual({ ok: true, value: { score: 7, maxScore: 10, feedback: "Good" } });
    expect(validateMark({ score: 0, maxScore: 5 })).toEqual({ ok: true, value: { score: 0, maxScore: 5, feedback: null } });
  });

  it("rejects missing, negative or over-maximum scores and very long feedback", () => {
    expect(validateMark({ maxScore: 10 }).ok).toBe(false);
    expect(validateMark({ score: -1, maxScore: 10 }).ok).toBe(false);
    expect(validateMark({ score: 11, maxScore: 10 }).ok).toBe(false);
    expect(validateMark({ score: 1, maxScore: 0 }).ok).toBe(false);
    expect(validateMark({ score: "7", maxScore: 10 }).ok).toBe(false);
    expect(validateMark({ score: 1, maxScore: 2, feedback: "x".repeat(2001) }).ok).toBe(false);
  });
});

describe("paperActor", () => {
  const enrolment = { centreId: "c1", studentId: "s1", session: { tutorId: "t1" }, student: { parentId: "p1" } };
  it("tells staff, the student and their parent apart; everyone else is nobody", () => {
    expect(paperActor({ id: "t1", role: "TEACHER", centerId: "c1" }, enrolment)).toBe("staff");
    expect(paperActor({ id: "a1", role: "CENTER_ADMIN", centerId: "c1" }, enrolment)).toBe("staff");
    expect(paperActor({ id: "s1", role: "STUDENT", centerId: "c1" }, enrolment)).toBe("student");
    expect(paperActor({ id: "p1", role: "PARENT", centerId: "c1" }, enrolment)).toBe("parent");
    expect(paperActor({ id: "t2", role: "TEACHER", centerId: "c1" }, enrolment)).toBeNull();
    expect(paperActor({ id: "s2", role: "STUDENT", centerId: "c1" }, enrolment)).toBeNull();
    expect(paperActor({ id: "a1", role: "CENTER_ADMIN", centerId: "c2" }, enrolment)).toBeNull();
  });
});

// ── Routes ──────────────────────────────────────────────────────────────────────────────────
vi.mock("@/lib/marking/ownership-db", () => ({ markBlock: vi.fn(async () => null), releaseClaim: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const m = () => ({ findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), createMany: vi.fn() });
  return { prisma: { studentSessionEnrollment: m(), sessionPlanItem: m(), paperWork: m(), activityLog: m(), guardianConsent: m() } };
});
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { POST as upload } from "@/app/api/academic/paper-work/route";
import { PATCH as mark } from "@/app/api/academic/paper-work/[id]/route";
import { GET as download } from "@/app/api/academic/paper-work/[id]/file/route";

type M = Record<"findUnique" | "findFirst" | "findMany" | "create" | "update" | "createMany", Mock>;
const db = prisma as unknown as Record<"studentSessionEnrollment" | "sessionPlanItem" | "paperWork" | "activityLog" | "guardianConsent", M>;
const as = (role: string, id: string, centerId = "c1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId, name: "U" } });

const ENROLMENT = {
  id: "e1",
  centreId: "c1",
  studentId: "s1",
  sessionId: "sess1",
  session: { tutorId: "t1", status: "LIVE" },
  student: { parentId: "p1" },
};
const form = (file: Buffer | null, fields: Record<string, string>) => {
  const fd = new FormData();
  if (file) fd.append("file", new Blob([new Uint8Array(file)]), "photo.jpg");
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return new NextRequest("http://x/api/academic/paper-work", { method: "POST", body: fd });
};

let dir = "";
beforeEach(() => {
  vi.clearAllMocks();
  dir = mkdtempSync(path.join(tmpdir(), "paper-"));
  process.env.UPLOAD_DIR = dir;
  db.studentSessionEnrollment.findUnique.mockResolvedValue(ENROLMENT);
  db.studentSessionEnrollment.findFirst.mockResolvedValue(ENROLMENT);
  db.sessionPlanItem.findUnique.mockResolvedValue({ id: "pi1", enrollmentId: "e1", exerciseId: null, kind: "WRITTEN" });
  db.paperWork.create.mockImplementation(({ data }) => Promise.resolve({ id: "pw1", ...data }));
  db.activityLog.createMany.mockResolvedValue({ count: 1 });
  db.guardianConsent.findMany.mockResolvedValue([{ studentId: "s1" }]); // WORK_PHOTOS consent in force
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("POST /api/academic/paper-work", () => {
  it("stores the photo in the centre's private folder and records PAPER_UPLOAD", async () => {
    as("TEACHER", "t1");
    const res = await upload(form(JPEG, { enrollmentId: "e1", planItemId: "pi1" }));
    expect(res.status).toBe(201);
    const data = db.paperWork.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ centreId: "c1", enrollmentId: "e1", studentId: "s1", planItemId: "pi1", mimeType: "image/jpeg", uploadedById: "t1" });
    expect(data.storageKey).toMatch(/^c1\/[\w-]+\.jpg$/);
    expect(readFileSync(path.join(dir, "paper", data.storageKey))).toEqual(JPEG);
    expect(db.activityLog.createMany.mock.calls[0][0].data[0]).toMatchObject({ activityType: "PAPER_UPLOAD", enrollmentId: "e1" });
    expect(createAuditLog).toHaveBeenCalledWith(expect.objectContaining({ action: "CREATE", resourceType: "PaperWork" }));
  });

  it("removes the stored file when the PaperWork row can't be saved", async () => {
    as("TEACHER", "t1");
    db.paperWork.create.mockRejectedValue(new Error("db down"));
    await expect(upload(form(JPEG, { enrollmentId: "e1" }))).rejects.toThrow("db down");
    const { readdirSync } = await import("node:fs");
    expect(readdirSync(path.join(dir, "paper", "c1"))).toEqual([]);
  });

  it("finds the student from a scanned tag", async () => {
    as("TEACHER", "t1");
    const res = await upload(form(PNG, { tag: "AE-s1-none-sess1" }));
    expect(res.status).toBe(201);
    expect(db.studentSessionEnrollment.findFirst.mock.calls[0][0].where).toEqual({ studentId: "s1", sessionId: "sess1" });
  });

  it("rejects files that are not JPEG/PNG/WebP/PDF, and files over 10 MB", async () => {
    as("TEACHER", "t1");
    expect((await upload(form(Buffer.from("GIF89a....."), { enrollmentId: "e1" }))).status).toBe(415);
    const big = Buffer.concat([JPEG, Buffer.alloc(MAX_PAPER_BYTES)]);
    expect((await upload(form(big, { enrollmentId: "e1" }))).status).toBe(413);
    expect((await upload(form(null, { enrollmentId: "e1" }))).status).toBe(400);
    expect((await upload(form(JPEG, { tag: "nonsense" }))).status).toBe(400);
    expect(db.paperWork.create).not.toHaveBeenCalled();
  });

  it("WF-3a: a student can't add photos once the tutor has ended the session for them; the tutor still can", async () => {
    db.studentSessionEnrollment.findUnique.mockResolvedValue({ ...ENROLMENT, endedAt: new Date() });
    as("STUDENT", "s1");
    expect((await upload(form(JPEG, { enrollmentId: "e1" }))).status).toBe(409);
    expect(db.paperWork.create).not.toHaveBeenCalled();
    as("TEACHER", "t1");
    expect((await upload(form(JPEG, { enrollmentId: "e1" }))).status).toBe(201);
  });

  it("refuses other tutors, other students, and a plan item from another enrolment", async () => {
    as("TEACHER", "t2");
    expect((await upload(form(JPEG, { enrollmentId: "e1" }))).status).toBe(404);
    as("STUDENT", "s2");
    expect((await upload(form(JPEG, { enrollmentId: "e1" }))).status).toBe(404);
    as("TEACHER", "t1");
    db.sessionPlanItem.findUnique.mockResolvedValue({ id: "pi9", enrollmentId: "e9", exerciseId: null, kind: "WRITTEN" });
    expect((await upload(form(JPEG, { enrollmentId: "e1", planItemId: "pi9" }))).status).toBe(400);
    expect(db.paperWork.create).not.toHaveBeenCalled();
  });

  it("needs a parent's WORK_PHOTOS consent for that student (TC-9)", async () => {
    as("TEACHER", "t1");
    db.guardianConsent.findMany.mockResolvedValue([]);
    const res = await upload(form(JPEG, { enrollmentId: "e1" }));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/consent/i);
    expect(db.guardianConsent.findMany.mock.calls[0][0].where).toMatchObject({ studentId: { in: ["s1"] }, kind: "WORK_PHOTOS", granted: true, withdrawnAt: null });
    expect(db.paperWork.create).not.toHaveBeenCalled();
  });

  it("lets a student upload their own work only while the session is live", async () => {
    as("STUDENT", "s1");
    expect((await upload(form(JPEG, { enrollmentId: "e1" }))).status).toBe(201);
    db.studentSessionEnrollment.findUnique.mockResolvedValue({ ...ENROLMENT, session: { tutorId: "t1", status: "COMPLETED" } });
    expect((await upload(form(JPEG, { enrollmentId: "e1" }))).status).toBe(409);
  });
});

describe("PATCH /api/academic/paper-work/[id] (marking)", () => {
  const ctx = { params: Promise.resolve({ id: "pw1" }) };
  const req = (body: object) => new NextRequest("http://x/api/academic/paper-work/pw1", { method: "PATCH", body: JSON.stringify(body) });
  beforeEach(() => {
    db.paperWork.findUnique.mockResolvedValue({ id: "pw1", enrollmentId: "e1", score: null, maxScore: null, feedback: null, enrollment: ENROLMENT });
    db.paperWork.update.mockImplementation(({ data }) => Promise.resolve({ id: "pw1", ...data }));
  });

  it("saves score and feedback, records PAPER_MARKED and audits before/after", async () => {
    as("TEACHER", "t1");
    const res = await mark(req({ score: 8, maxScore: 10, feedback: "Neat working" }), ctx);
    expect(res.status).toBe(200);
    expect(db.paperWork.update.mock.calls[0][0].data).toMatchObject({ score: 8, maxScore: 10, feedback: "Neat working", markedById: "t1" });
    expect(db.activityLog.createMany.mock.calls[0][0].data[0]).toMatchObject({ activityType: "PAPER_MARKED", activityId: "pw1" });
    expect(createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UPDATE", resourceType: "PaperWork", resourceId: "pw1", beforeState: expect.objectContaining({ score: null }), afterState: expect.objectContaining({ score: 8 }) }),
    );
  });

  it("only staff of that session mark, and the mark must be valid", async () => {
    as("STUDENT", "s1");
    expect((await mark(req({ score: 8, maxScore: 10 }), ctx)).status).toBe(404);
    as("TEACHER", "t2");
    expect((await mark(req({ score: 8, maxScore: 10 }), ctx)).status).toBe(404);
    as("TEACHER", "t1");
    expect((await mark(req({ score: 11, maxScore: 10 }), ctx)).status).toBe(400);
    expect(db.paperWork.update).not.toHaveBeenCalled();
  });
});

describe("GET /api/academic/paper-work/[id]/file", () => {
  const ctx = { params: Promise.resolve({ id: "pw1" }) };
  beforeEach(async () => {
    const { writeFileSync, mkdirSync } = await import("node:fs");
    mkdirSync(path.join(dir, "paper", "c1"), { recursive: true });
    writeFileSync(path.join(dir, "paper", "c1", "pw1.png"), PNG);
    db.paperWork.findUnique.mockResolvedValue({ id: "pw1", storageKey: "c1/pw1.png", mimeType: "image/png", enrollment: ENROLMENT });
  });

  it("streams the file privately to the student, their parent and staff", async () => {
    for (const [role, id] of [["STUDENT", "s1"], ["PARENT", "p1"], ["TEACHER", "t1"]] as const) {
      as(role, id);
      const res = await download(new NextRequest("http://x"), ctx);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("image/png");
      expect(res.headers.get("cache-control")).toBe("private, no-store");
      expect(Buffer.from(await res.arrayBuffer())).toEqual(PNG);
    }
  });

  it("is not found for anyone else", async () => {
    as("STUDENT", "s2");
    expect((await download(new NextRequest("http://x"), ctx)).status).toBe(404);
    as("PARENT", "p2");
    expect((await download(new NextRequest("http://x"), ctx)).status).toBe(404);
  });
});
