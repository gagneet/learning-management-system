// @featuretrace:notifications — NOT-10: notices follow the data. Raised by the app's own functions (also in the seed), read once the item is dealt with.
// Layer: test
// Data flow: tests → lib/notifications-db.ts settleNotifications · lib/help-requests-db.ts raise/move · PATCH help request · seed live room (mocked Prisma) (global)
// Related: lib/notifications-db.ts
//          lib/help-requests-db.ts
//          lib/curriculum/lesson-suggestions.ts
//          prisma/seed-demo-extras.ts
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import type { Mock } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn(), auditCreate: vi.fn() }));
vi.mock("@/lib/tutoring/work-record", () => ({ recordWork: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const client = {
    helpRequest: { findUnique: vi.fn(), updateManyAndReturn: vi.fn() },
    notification: { create: vi.fn(), createMany: vi.fn(), updateMany: vi.fn() },
    user: { findMany: vi.fn() },
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((fn: (tx: typeof client) => unknown) => fn(client));
  return { prisma: client };
});

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { recordWork } from "@/lib/tutoring/work-record";
import { settleNotifications } from "@/lib/notifications-db";
import { NOTIFICATION_TEMPLATES, SETTLED_TYPES } from "@/lib/notifications";
import { moveHelpRequests, raiseHelpRequest } from "@/lib/help-requests-db";
import { endOpenEnrolments } from "@/lib/tutoring/session-end";
import { notifySuggestionArrived, notifySuggestionDecided, settleSuggestion } from "@/lib/curriculum/lesson-suggestions";
import { PATCH } from "@/app/api/academic/help-requests/[id]/route";
import { animateLiveSession } from "@/prisma/seed-demo-extras";

const m = (fn: unknown) => fn as Mock;
const db = prisma as unknown as {
  helpRequest: Record<"findUnique" | "updateManyAndReturn", Mock>;
  notification: Record<"create" | "createMany" | "updateMany", Mock>;
  user: Record<"findMany", Mock>;
};
const settleCalls = () => db.notification.updateMany.mock.calls.map((c) => c[0]);
const helpSettle = (...ids: string[]) => ({
  where: { type: "HELP_REQUEST", settledAt: null, OR: ids.map((id) => ({ data: { path: ["helpRequestId"], equals: id } })) },
  data: { read: true, settledAt: expect.any(Date) },
});

beforeEach(() => {
  vi.clearAllMocks();
  db.notification.create.mockResolvedValue({});
  db.notification.createMany.mockImplementation(async ({ data }: { data: unknown[] }) => ({ count: data.length }));
  db.notification.updateMany.mockResolvedValue({ count: 1 });
  db.helpRequest.updateManyAndReturn.mockResolvedValue([{ id: "h1" }]);
});

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(name) ? [p] : [];
  });
}

const patch = (body: object, user: { id: string; role: string }) => {
  m(auth).mockResolvedValue({ user: { ...user, name: "U", centerId: "c1" } });
  return PATCH(new NextRequest("http://x/api/v1/help-requests/h1", { method: "PATCH", body: JSON.stringify(body) }), { params: Promise.resolve({ id: "h1" }) });
};
const existing = (status: string) =>
  db.helpRequest.findUnique.mockResolvedValue({ id: "h1", studentId: "s1", centreId: "c1", status, acknowledgedAt: null, resolvedAt: null, resolvedById: null, responseText: null });

describe("negative", () => {
  it("settling one request's notices matches only that type and that id, for nobody in particular (so other requests and other users stay)", async () => {
    await settleNotifications("HELP_REQUEST", "helpRequestId", ["h1"]);
    expect(settleCalls()).toEqual([helpSettle("h1")]);
  });

  it("no ids → no write", async () => {
    expect(await settleNotifications("HELP_REQUEST", "helpRequestId", [])).toBe(0);
    expect(db.notification.updateMany).not.toHaveBeenCalled();
  });

  it("informational notices are never auto-read: only SETTLED_TYPES are settled anywhere in the app", () => {
    for (const t of SETTLED_TYPES) expect(NOTIFICATION_TEMPLATES[t]).toBeDefined();
    expect(SETTLED_TYPES).not.toContain("SESSION_REPORT_READY");
    expect(SETTLED_TYPES).not.toContain("ACHIEVEMENT_EARNED");
    const used = ["app", "lib", "scripts"].flatMap(files).flatMap((f) => [...readFileSync(f, "utf8").matchAll(/settleNotifications\(\s*"([A-Z_]+)"/g)].map((x) => x[1]));
    expect(used.length).toBeGreaterThan(0);
    for (const t of used) expect(SETTLED_TYPES as readonly string[]).toContain(t);
  });

  it("a reply that leaves the request Waiting does not settle it; a move back to PENDING never does", async () => {
    existing("PENDING");
    expect((await patch({ responseText: "Look at step 2" }, { id: "t1", role: "TEACHER" })).status).toBe(200);
    expect(db.notification.updateMany).not.toHaveBeenCalled();
    await moveHelpRequests(prisma, { id: "h1" }, { status: "PENDING" });
    expect(db.notification.updateMany).not.toHaveBeenCalled();
  });
});

describe("positive", () => {
  it("raise → the session tutor gets one HELP_REQUEST notice, keyed by the request, and the work record notes it", async () => {
    const fake = { helpRequest: { create: vi.fn(async () => ({ id: "h9", student: { name: "Sam" } })) } };
    await raiseHelpRequest(fake as never, { studentId: "s1", enrollmentId: "e1", centreId: "c1", priority: "MEDIUM" }, { id: "sess1", title: "Maths", tutorId: "t1" });
    expect(m(fake.helpRequest.create).mock.calls[0][0].data).toMatchObject({ studentId: "s1", sessionId: "sess1", status: "PENDING" });
    expect(db.notification.create).toHaveBeenCalledTimes(1);
    expect(db.notification.create.mock.calls[0][0].data).toMatchObject({ type: "HELP_REQUEST", userId: "t1", data: { helpRequestId: "h9", sessionId: "sess1" } });
    expect(m(recordWork).mock.calls[0][1]).toMatchObject({ enrollmentId: "e1", type: "HELP_REQUESTED", activityId: "h9" });
  });

  it.each([
    ["ACKNOWLEDGED", { id: "t1", role: "TEACHER" }],
    ["IN_PROGRESS", { id: "t1", role: "TEACHER" }],
    ["RESOLVED", { id: "sup1", role: "CENTER_SUPERVISOR" }],
    ["CANCELLED", { id: "s1", role: "STUDENT" }],
  ])("PATCH → %s marks the request's notices read, in the same transaction", async (status, user) => {
    existing("PENDING");
    expect((await patch({ status }, user)).status).toBe(200);
    expect(settleCalls()).toEqual([helpSettle("h1")]);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it("session ended for all → every closed request's notices are read", async () => {
    db.helpRequest.updateManyAndReturn.mockResolvedValue([{ id: "h1" }, { id: "h2" }]);
    const tx = { ...prisma, studentSessionEnrollment: { updateMany: vi.fn() } };
    await endOpenEnrolments(tx as never, ["sess1"], new Date(), "t1");
    expect(settleCalls()).toEqual([helpSettle("h1", "h2")]);
  });

  it("a lesson suggestion decided → its 'Lesson change suggested' notices are read for every decider; the tutor is told", async () => {
    await settleSuggestion("ap1");
    await notifySuggestionDecided({ id: "ap1", requestedById: "t1", metadata: { lessonTitle: "Fractions" } }, "accepted", "Sue", null);
    expect(settleCalls()).toEqual([{ where: { type: "LESSON_SUGGESTION_RECEIVED", settledAt: null, OR: [{ data: { path: ["approvalId"], equals: "ap1" } }] }, data: { read: true, settledAt: expect.any(Date) } }]);
    expect(db.notification.create.mock.calls[0][0].data).toMatchObject({ type: "LESSON_SUGGESTION_DECIDED", userId: "t1" });
  });

  it("the seeded live room raises its help requests through raiseHelpRequest: the tutor's notices equal the room's open requests", async () => {
    const plan = [{ id: "p1", order: 0, kind: "COMPUTER", plannedMinutes: 10 }];
    const enrolments = Array.from({ length: 12 }, (_, i) => ({ id: `e${i}`, studentId: `s${i}`, planItems: plan }));
    let n = 0;
    const created: { status: string; sessionId: string }[] = [];
    const fake = {
      session: { findUniqueOrThrow: vi.fn(async () => ({ id: "live", title: "Live room", tutorId: "teacher" })) },
      studentSessionEnrollment: { findMany: vi.fn(async () => enrolments), update: vi.fn() },
      sessionPlanItem: { updateMany: vi.fn(), update: vi.fn() },
      helpRequest: {
        create: vi.fn(async ({ data }: { data: { status: string; sessionId: string } }) => {
          created.push(data);
          return { id: `h${++n}`, student: { name: `Student ${n}` } };
        }),
      },
      activityLog: { create: vi.fn() },
      videoParticipant: { create: vi.fn() },
    };
    await animateLiveSession(fake as never, { centreId: "c1", now: new Date("2026-12-11T05:00:00Z") } as never, "live");
    const open = created.filter((h) => h.status === "PENDING" && h.sessionId === "live");
    expect(open.length).toBeGreaterThan(0);
    const told = db.notification.create.mock.calls.map((c) => c[0].data).filter((d) => d.type === "HELP_REQUEST" && d.userId === "teacher" && !d.read);
    expect(told).toHaveLength(open.length);
  });
});

describe("edge", () => {
  it("two deciders told about one suggestion; one decides → the settle has no user filter, so it is read for both", async () => {
    db.user.findMany.mockResolvedValue([{ id: "sup1" }, { id: "adm1" }]);
    await notifySuggestionArrived({ approvalId: "ap1", centreId: "c1", tutorId: "t1", tutorName: "Tess", lessonTitle: "Fractions" });
    expect(db.notification.createMany.mock.calls[0][0].data.map((r: { userId: string; data: { approvalId: string } }) => [r.userId, r.data.approvalId])).toEqual([["sup1", "ap1"], ["adm1", "ap1"]]);
    await settleSuggestion("ap1");
    expect(settleCalls()[0].where).not.toHaveProperty("userId");
  });

  it("a help notice for two staff (one acknowledges) → read for both: no user filter", async () => {
    existing("PENDING");
    await patch({ status: "ACKNOWLEDGED" }, { id: "t1", role: "TEACHER" });
    expect(settleCalls()[0].where).not.toHaveProperty("userId");
  });

  it("seeding twice leaves no stale notices: the seed clears Notification and never writes help requests or notices itself", () => {
    const seed = readFileSync(join("prisma", "seed.ts"), "utf8");
    expect(seed).toMatch(/prisma\.notification\.deleteMany\(\{\}\)/);
    for (const f of files("prisma")) {
      const src = readFileSync(f, "utf8");
      expect(src, f).not.toMatch(/\bnotification\s*\.\s*(create|createMany|update|updateMany)\s*\(/);
      expect(src, f).not.toMatch(/\bhelpRequest\s*\.\s*(create|createMany)\s*\(/);
    }
  });

  it("a decline settles inside its transaction: the client passed in is used, so a failure rolls the decision back", async () => {
    const tx = { notification: { updateMany: vi.fn(async () => ({ count: 2 })) } };
    expect(await settleSuggestion("ap1", tx as never)).toBe(2);
    expect(tx.notification.updateMany).toHaveBeenCalledTimes(1);
    expect(db.notification.updateMany).not.toHaveBeenCalled();
  });

  it("telling the tutor no longer settles anything (accept settles only after the change is applied)", async () => {
    await notifySuggestionDecided({ id: "ap1", requestedById: "t1", metadata: {} }, "accepted", "Sue", null);
    expect(settleCalls()).toEqual([]);
  });
});
