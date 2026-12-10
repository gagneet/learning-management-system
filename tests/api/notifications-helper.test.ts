// @featuretrace:notifications — NOT-1: every notification row is written by notify()/notifyAll(), each type links in-app.
// Layer: test
// Data flow: tests → lib/notifications-db.ts (mocked Prisma) · static scan of app/, lib/, scripts/ (global)
// Related: lib/notifications-db.ts
//          lib/notifications.ts
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import type { Mock } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: { notification: { create: vi.fn(), createMany: vi.fn() } },
}));

import { prisma } from "@/lib/prisma";
import { notify, notifyAll } from "@/lib/notifications-db";
import { NOTIFICATION_TEMPLATES, createNotification, type NotificationType } from "@/lib/notifications";

const create = prisma.notification.create as unknown as Mock;
const createMany = prisma.notification.createMany as unknown as Mock;

beforeEach(() => {
  create.mockReset().mockResolvedValue({});
  createMany.mockReset().mockImplementation(async ({ data }: { data: unknown[] }) => ({ count: data.length }));
});

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(name) ? [p] : [];
  });
}

describe("negative", () => {
  it("a database error resolves to 0 and does not throw", async () => {
    create.mockRejectedValue(new Error("down"));
    createMany.mockRejectedValue(new Error("down"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await notify("TICKET_REPLY", "u1", { replierName: "A", subject: "S", ticketId: "t1", basePath: "/dashboard/parent/tickets" })).toBe(0);
    expect(await notifyAll([createNotification("CHILD_BADGE_EARNED", "p1", { studentName: "Mia", badgeName: "Level Up" })])).toBe(0);
    expect(log).toHaveBeenCalledTimes(2);
    log.mockRestore();
  });

  it("POST and PATCH /api/notifications are gone", async () => {
    const route = await import("@/app/api/notifications/route");
    expect("POST" in route).toBe(false);
    expect("PATCH" in route).toBe(false);
    expect(typeof route.GET).toBe("function");
  });

  it("nothing outside lib/notifications-db.ts writes notification rows", () => {
    const writers = ["app", "lib", "scripts"].flatMap(files)
      .filter((f) => /\bnotification\s*\.\s*create(Many)?\s*\(/.test(readFileSync(f, "utf8")))
      .filter((f) => !f.endsWith(join("lib", "notifications-db.ts")));
    expect(writers).toEqual([]);
  });
});

describe("positive", () => {
  it("notify writes the template's title, message, link and priority", async () => {
    expect(await notify("TICKET_ASKED", "t1", { parentName: "Robert", studentName: "Mia", sessionTitle: "Maths", sessionDate: "Wed 9 Dec", ticketId: "tk1" })).toBe(1);
    const row = create.mock.calls[0][0].data;
    expect(row).toMatchObject({ type: "TICKET_ASKED", userId: "t1", link: "/dashboard/tutor/tickets/tk1", priority: "MEDIUM", read: false });
    expect(row.title).toBe(NOTIFICATION_TEMPLATES.TICKET_ASKED.title);
    expect(row.message).toContain("Robert asked about Mia");
  });

  it("notifyAll writes every row in one call", async () => {
    const rows = [
      createNotification("ACHIEVEMENT_EARNED", "s1", { badgeName: "Level Up" }),
      createNotification("CHILD_BADGE_EARNED", "p1", { studentName: "Mia", badgeName: "Level Up" }),
    ];
    expect(await notifyAll(rows)).toBe(2);
    expect(createMany).toHaveBeenCalledTimes(1);
    expect(createMany.mock.calls[0][0].data.map((r: { userId: string }) => r.userId)).toEqual(["s1", "p1"]);
  });

  it("every template links in-app", () => {
    for (const type of Object.keys(NOTIFICATION_TEMPLATES) as NotificationType[]) {
      const link = NOTIFICATION_TEMPLATES[type].getLink({ helpRequestId: "h", sessionId: "s", ticketId: "t", basePath: "/dashboard/parent/tickets", studentId: "st", subject: "MATHS", reportId: "r" });
      expect(link, type).toMatch(/^\/(?!\/)/);
    }
  });
});

describe("edge", () => {
  it("a ticket reply never links off the app, whatever basePath says (review on #151)", () => {
    const link = (basePath: string) => NOTIFICATION_TEMPLATES.TICKET_REPLY.getLink({ basePath, ticketId: "t1" });
    expect(link("/dashboard/parent/tickets")).toBe("/dashboard/parent/tickets/t1");
    expect(link("https://evil.example")).toBe("/dashboard/supervisor/tickets/t1");
    expect(link("//evil.example")).toBe("/dashboard/supervisor/tickets/t1");
  });

  it("notifyAll([]) writes nothing", async () => {
    expect(await notifyAll([])).toBe(0);
    expect(createMany).not.toHaveBeenCalled();
  });

  it("extra replaces the stored data, not the message", async () => {
    await notify("HELP_REQUEST", "t1", { studentName: "Sam", sessionTitle: "Maths", helpRequestId: "h1" }, { helpRequestId: "h1", sessionId: "s1" });
    const row = create.mock.calls[0][0].data;
    expect(row.data).toEqual({ helpRequestId: "h1", sessionId: "s1" });
    expect(row.message).toBe("Sam needs help in Maths.");
    expect(row.link).toBe("/dashboard/tutor/help/h1");
  });
});
