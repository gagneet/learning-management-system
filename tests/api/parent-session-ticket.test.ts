// @featuretrace:parent-session — WF-14: "Ask about this session". A parent's ticket names the child, session and tutor and is
// assigned to the session's tutor (who is told); parents may raise only parent-facing types; the parent is told of a reply.
// Layer: test
// Data flow: POST /api/tickets {sessionId, studentId} · POST /api/tickets/[id]/comments (mocked Prisma) → Ticket, Notification (centre-scoped)
// Related: app/api/tickets/route.ts
//          app/api/tickets/[id]/comments/route.ts
//          components/tickets/ticketUi.ts (PARENT_TICKET_TYPES)
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { POST as createTicket } from "@/app/api/tickets/route";
import { POST as addComment } from "@/app/api/tickets/[id]/comments/route";
import { PARENT_TICKET_TYPES, ticketTypeWord } from "@/components/tickets/ticketUi";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), createAuditLog: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: vi.fn(), findFirst: vi.fn() },
    studentSessionEnrollment: { findUnique: vi.fn() },
    center: { findUnique: vi.fn() },
    sLAConfig: { findFirst: vi.fn() },
    ticket: { count: vi.fn(), create: vi.fn(), findUnique: vi.fn() },
    ticketComment: { create: vi.fn() },
    notification: { create: vi.fn() },
  },
}));

const m = (f: unknown) => f as Mock;
const as = (role = "PARENT", id = "p1") => m(auth).mockResolvedValue({ user: { id, role, centerId: "c1", name: "Robert Johnson", email: "r@x" } });
const req = (url: string, body: unknown) => new NextRequest(url, { method: "POST", body: JSON.stringify(body) });
const ASK = { sessionId: "se1", studentId: "s1", type: "GENERAL", priority: "MEDIUM", description: "How did the fractions go today?" };
const SESSION = { id: "se1", title: "Maths", startTime: new Date("2026-12-09T05:00:00Z"), centreId: "c1", tutorId: "t1", tutor: { name: "John Teacher" } };

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.user.findUnique).mockResolvedValue({ id: "s1", name: "Jane Johnson", role: "STUDENT", parentId: "p1" });
  m(prisma.user.findFirst).mockResolvedValue({ name: "Jane Johnson" }); // the parent's own child (studentReadWhere)
  m(prisma.studentSessionEnrollment.findUnique).mockResolvedValue({ session: SESSION });
  m(prisma.center.findUnique).mockResolvedValue({ timezone: "Australia/Sydney" });
  m(prisma.sLAConfig.findFirst).mockResolvedValue(null);
  m(prisma.ticket.count).mockResolvedValue(0);
  m(prisma.ticket.create).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "tk1", ...data }));
});

describe("parent ticket types", () => {
  it("parents get Question (GENERAL) and Complaint only", () => {
    expect(PARENT_TICKET_TYPES).toEqual(["GENERAL", "COMPLAINT"]);
    expect(ticketTypeWord("GENERAL", true)).toBe("Question");
    expect(ticketTypeWord("GENERAL", false)).toBe("General");
  });
});

describe("POST /api/tickets: Ask about this session", () => {
  it("positive: assigned to the session's tutor, naming child, session and tutor; the tutor is told", async () => {
    as();
    const res = await createTicket(req("http://x/api/tickets", ASK));
    expect(res.status).toBe(201);
    const data = m(prisma.ticket.create).mock.calls[0][0].data;
    expect(data).toMatchObject({ assignedToId: "t1", centreId: "c1", createdById: "p1", type: "GENERAL" });
    expect(data.subject).toBe("Question about Jane's session on Wed 9 Dec · 4:00 pm");
    expect(data.description).toBe('About Jane Johnson\'s session "Maths" on Wed 9 Dec · 4:00 pm with John Teacher.\n\nHow did the fractions go today?');
    expect(m(prisma.notification.create).mock.calls[0][0].data).toMatchObject({ userId: "t1", type: "TICKET_ASKED", link: "/dashboard/tutor/tickets/tk1" });
  });

  it("negative: another family's child, or a session the child isn't in → 404; no ticket", async () => {
    as();
    m(prisma.user.findFirst).mockResolvedValueOnce(null); // another family's child
    expect((await createTicket(req("http://x/api/tickets", ASK))).status).toBe(404);
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValueOnce(null);
    expect((await createTicket(req("http://x/api/tickets", ASK))).status).toBe(404);
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValueOnce({ session: { ...SESSION, centreId: "c2" } });
    expect((await createTicket(req("http://x/api/tickets", ASK))).status).toBe(404);
    expect(prisma.ticket.create).not.toHaveBeenCalled();
  });

  it("negative: staff-only types are refused for parents (403); unknown types for anyone (400)", async () => {
    as();
    for (const type of ["IT", "INVENTORY", "MAINTENANCE"]) {
      expect((await createTicket(req("http://x/api/tickets", { ...ASK, type }))).status, type).toBe(403);
      expect((await createTicket(req("http://x/api/tickets", { subject: "Broken tap", description: "The tap leaks a lot", type, priority: "LOW" }))).status).toBe(403);
    }
    expect((await createTicket(req("http://x/api/tickets", { ...ASK, type: "NOPE" }))).status).toBe(400);
    expect(prisma.ticket.create).not.toHaveBeenCalled();
  });

  it("negative: a malformed or empty body is a 400, not a 500", async () => {
    as();
    expect((await createTicket(new NextRequest("http://x/api/tickets", { method: "POST", body: "{not json" }))).status).toBe(400);
    expect((await createTicket(new NextRequest("http://x/api/tickets", { method: "POST" }))).status).toBe(400);
    expect((await createTicket(req("http://x/api/tickets", [1, 2]))).status).toBe(400);
    expect(prisma.ticket.create).not.toHaveBeenCalled();
  });

  it("negative: a session link is for parents; staff keep the general form", async () => {
    as("TEACHER", "t9");
    expect((await createTicket(req("http://x/api/tickets", ASK))).status).toBe(400);
    expect((await createTicket(req("http://x/api/tickets", { subject: "Projector", description: "Projector is broken", type: "IT", priority: "LOW" }))).status).toBe(201);
  });
});

describe("POST /api/tickets/[id]/comments: the asker hears back", () => {
  const comment = (over: Record<string, unknown> = {}) => {
    m(prisma.ticket.findUnique).mockResolvedValue({ centreId: "c1", createdById: "p1", createdBy: { role: "PARENT" }, assignedToId: "t1", ticketNumber: "TICK-1", subject: "Question", ...over });
    m(prisma.ticketComment.create).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "cm1", ...data }));
  };
  const post = (text: string, isInternal = false) =>
    addComment(req("http://x/api/tickets/tk1/comments", { text, isInternal }), { params: Promise.resolve({ id: "tk1" }) });

  it("positive: the tutor's reply notifies the parent who raised it", async () => {
    comment();
    as("TEACHER", "t1");
    expect((await post("It went well!")).status).toBe(201);
    expect(m(prisma.notification.create).mock.calls[0][0].data).toMatchObject({ userId: "p1", type: "TICKET_REPLY", link: "/dashboard/parent/tickets/tk1" });
  });
  it("negative: no notice for your own comment or an internal note", async () => {
    comment();
    as("PARENT", "p1");
    await post("Thanks");
    as("CENTER_SUPERVISOR", "sup1");
    await post("Staff only", true);
    expect(prisma.notification.create).not.toHaveBeenCalled();
  });
});
