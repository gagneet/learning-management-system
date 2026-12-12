// @featuretrace:tutor-note-edit — AUD-ui-4: the author edits their note; the author or a centre leader deletes it; same centre,
// student read through canReadStudent (404 otherwise); audited with the client IP.
// Layer: test
// Data flow: tests → canEditNote / canDeleteNote / parseNoteEdit · PATCH / DELETE /api/v1/tutor-notes/[id] (centre-scoped)
// Related: lib/tutor-notes.ts, app/api/v1/tutor-notes/[id]/route.ts
import type { Mock } from "vitest";
import type { Session } from "next-auth";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth as authFn } from "@/lib/auth";
import { auditDelete, auditUpdate } from "@/lib/audit";
import { canDeleteNote, canEditNote, NOTE_MAX, parseNoteEdit } from "@/lib/tutor-notes";
import { DELETE, PATCH } from "@/app/api/v1/tutor-notes/[id]/route";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    center: { findUnique: vi.fn() },
    user: { count: vi.fn() },
    tutorNote: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn(), auditDelete: vi.fn() }));

const m = <T>(fn: T) => fn as unknown as Mock;
const as = (role: string, id = "t1", centerId = "c1") =>
  m(authFn).mockResolvedValue({ user: { id, role, centerId, name: "U" } } as unknown as Session);
const note = { id: "n1", tutorId: "t1", studentId: "s1", visibility: "EXTERNAL", content: "Old text", createdAt: new Date(0), student: { centerId: "c1" } };
const params = { params: Promise.resolve({ id: "n1" }) };
const patch = (body: unknown) =>
  PATCH(new NextRequest("http://x/api/v1/tutor-notes/n1", { method: "PATCH", body: JSON.stringify(body), headers: { "x-real-ip": "10.0.0.9" } }), params);
const del = () => DELETE(new NextRequest("http://x/api/v1/tutor-notes/n1", { method: "DELETE", headers: { "x-real-ip": "10.0.0.9" } }), params);

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.center.findUnique).mockResolvedValue({ settings: {} });
  // canReadStudent: the note's student is in c1, so a reader from c2 doesn't find them.
  m(prisma.user.count).mockImplementation(async ({ where }: { where: object }) => (JSON.stringify(where).includes('"centerId":"c2"') ? 0 : 1));
  m(prisma.tutorNote.findUnique).mockResolvedValue(note);
  m(prisma.tutorNote.update).mockImplementation(({ data }: { data: object }) => Promise.resolve({ ...note, ...data }));
  m(prisma.tutorNote.delete).mockResolvedValue(note);
});

describe("rules", () => {
  it("only the author edits; the author or a centre leader deletes", () => {
    expect(canEditNote({ id: "t1" }, { tutorId: "t1" })).toBe(true);
    expect(canEditNote({ id: "t2" }, { tutorId: "t1" })).toBe(false);
    expect(canDeleteNote({ id: "t2", role: "TEACHER" }, { tutorId: "t1" })).toBe(false);
    expect(canDeleteNote({ id: "t1", role: "TEACHER" }, { tutorId: "t1" })).toBe(true);
    for (const role of ["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"] as const) {
      expect(canDeleteNote({ id: "x", role }, { tutorId: "t1" }), role).toBe(true);
    }
    expect(canDeleteNote({ id: "x", role: "ASSESSOR" }, { tutorId: "t1" })).toBe(false);
  });
  it("parseNoteEdit: trims; refuses empty, too long, bad visibility and nothing to change", () => {
    expect(parseNoteEdit({ content: "  Hi  " })).toEqual({ ok: true, data: { content: "Hi" } });
    expect(parseNoteEdit({ visibility: "INTERNAL" })).toEqual({ ok: true, data: { visibility: "INTERNAL" } });
    expect(parseNoteEdit({ content: "   " }).ok).toBe(false);
    expect(parseNoteEdit({ content: 5 }).ok).toBe(false);
    expect(parseNoteEdit({ content: "x".repeat(NOTE_MAX + 1) }).ok).toBe(false);
    expect(parseNoteEdit({ visibility: "PUBLIC" }).ok).toBe(false);
    expect(parseNoteEdit({}).ok).toBe(false);
    expect(parseNoteEdit(null).ok).toBe(false);
  });
});

describe("PATCH /api/v1/tutor-notes/[id]", () => {
  it("neg: another tutor in the centre → 403, nothing written", async () => {
    as("TEACHER", "t2");
    expect((await patch({ content: "New" })).status).toBe(403);
    expect(prisma.tutorNote.update).not.toHaveBeenCalled();
  });
  it("neg: a centre admin can't rewrite a tutor's words → 403", async () => {
    as("CENTER_ADMIN", "a1");
    expect((await patch({ content: "New" })).status).toBe(403);
  });
  it("neg: another centre → 404 (no probing)", async () => {
    as("TEACHER", "t1", "c2");
    expect((await patch({ content: "New" })).status).toBe(404);
    expect(prisma.tutorNote.update).not.toHaveBeenCalled();
  });
  it("neg: the author can no longer read the student (own-students switch) → 404", async () => {
    as("TEACHER");
    m(prisma.user.count).mockResolvedValue(0);
    expect((await patch({ content: "New" })).status).toBe(404);
  });
  it("neg: student and parent → 403 before any lookup", async () => {
    for (const role of ["STUDENT", "PARENT", "FINANCE_ADMIN"]) {
      as(role, "t1");
      expect((await patch({ content: "New" })).status, role).toBe(403);
    }
    expect(prisma.tutorNote.findUnique).not.toHaveBeenCalled();
  });
  it("edge: empty text → 400, nothing written", async () => {
    as("TEACHER");
    expect((await patch({ content: "  " })).status).toBe(400);
    expect(prisma.tutorNote.update).not.toHaveBeenCalled();
  });
  it("pos: the author edits text and visibility; audited before/after with the client IP, text not copied", async () => {
    as("TEACHER");
    const res = await patch({ content: " New text ", visibility: "INTERNAL" });
    expect(res.status).toBe(200);
    expect(m(prisma.tutorNote.update).mock.calls[0][0]).toMatchObject({ where: { id: "n1" }, data: { content: "New text", visibility: "INTERNAL" } });
    const call = m(auditUpdate).mock.calls[0];
    expect(call[5]).toEqual({ visibility: "EXTERNAL", length: 8 });
    expect(call[6]).toEqual({ visibility: "INTERNAL", length: 8, contentEdited: true });
    expect(call[7]).toBe("c1");
    expect(call[8]).toBe("10.0.0.9");
    expect(JSON.stringify(call)).not.toContain("Old text");
  });
  it("edge: a note on a session with a released report: only the note row changes (the report keeps its own copy)", async () => {
    as("TEACHER");
    m(prisma.tutorNote.findUnique).mockResolvedValue({ ...note, enrollmentId: "e1" });
    expect((await patch({ content: "Fixed a typo" })).status).toBe(200);
    // The mock prisma has no sessionReport: any write to a report would throw and answer 500.
    expect(prisma.tutorNote.update).toHaveBeenCalledTimes(1);
  });
});

describe("DELETE /api/v1/tutor-notes/[id]", () => {
  it("neg: another tutor → 403; another centre → 404; student → 403", async () => {
    as("TEACHER", "t2");
    expect((await del()).status).toBe(403);
    as("CENTER_ADMIN", "a1", "c2");
    expect((await del()).status).toBe(404);
    as("STUDENT", "s1");
    expect((await del()).status).toBe(403);
    expect(prisma.tutorNote.delete).not.toHaveBeenCalled();
  });
  it("pos: the author deletes; audited with the client IP", async () => {
    as("TEACHER");
    expect((await del()).status).toBe(200);
    expect(prisma.tutorNote.delete).toHaveBeenCalledWith({ where: { id: "n1" } });
    const call = m(auditDelete).mock.calls[0];
    expect(call[5]).toMatchObject({ studentId: "s1", tutorId: "t1", visibility: "EXTERNAL" });
    expect(call[6]).toBe("c1");
    expect(call[7]).toBe("10.0.0.9");
  });
  it("pos: a supervisor deletes another tutor's note in their centre", async () => {
    as("CENTER_SUPERVISOR", "sup1");
    expect((await del()).status).toBe(200);
  });
});
