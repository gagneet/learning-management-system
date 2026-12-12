// @featuretrace:notifications — AUD-performance-6 (P-M9): the bell's poll reads only the fields the bell shows, newest 50, on a [userId, createdAt] index.
// Layer: test
// Data flow: tests → app/api/notifications/route.ts GET (mocked auth and Prisma) · prisma/schema.prisma, prisma/migrations (static) (global)
// Related: app/api/notifications/route.ts
//          components/NotificationBell.tsx
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Mock } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { notification: { findMany: vi.fn() } } }));

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { GET } from "@/app/api/notifications/route";
import type { NextRequest } from "next/server";

const findMany = prisma.notification.findMany as unknown as Mock;
const authMock = auth as unknown as Mock;
const req = new Request("http://localhost/api/notifications") as unknown as NextRequest;
/** What NotificationBell / NotificationProvider read from a row. */
const BELL_FIELDS = ["createdAt", "id", "link", "message", "priority", "read", "settledAt", "title", "type"];

beforeEach(() => {
  authMock.mockReset().mockResolvedValue({ user: { id: "u1" } });
  findMany.mockReset().mockResolvedValue([]);
});

describe("negative", () => {
  it("selects only the bell's fields (no data, userId or updatedAt)", async () => {
    await GET(req);
    const { select } = findMany.mock.calls[0][0];
    expect(Object.keys(select).sort()).toEqual(BELL_FIELDS);
  });

  it("signed out: 401 and no read", async () => {
    authMock.mockResolvedValue(null);
    expect((await GET(req)).status).toBe(401);
    expect(findMany).not.toHaveBeenCalled();
  });
});

describe("positive", () => {
  it("reads the user's own rows, newest first, and returns them as before", async () => {
    const row = { id: "n1", type: "HELP_REQUEST", title: "Help requested", message: "m", link: "/x", read: false, priority: "URGENT", createdAt: new Date(), settledAt: null };
    findMany.mockResolvedValue([row]);
    const body = await (await GET(req)).json();
    expect(findMany.mock.calls[0][0]).toMatchObject({ where: { userId: "u1" }, orderBy: { createdAt: "desc" } });
    expect(body.count).toBe(1);
    expect(body.notifications[0].id).toBe("n1");
  });
});

describe("edge", () => {
  it("a user with more than 50 notices still gets the newest 50", async () => {
    await GET(req);
    expect(findMany.mock.calls[0][0]).toMatchObject({ orderBy: { createdAt: "desc" }, take: 50 });
  });

  it("the schema and a migration have the [userId, createdAt] index the poll uses", () => {
    const schema = readFileSync("prisma/schema.prisma", "utf8");
    const model = schema.slice(schema.indexOf("model Notification {"));
    expect(model.slice(0, model.indexOf("\n}"))).toContain("@@index([userId, createdAt])");
    const dir = "prisma/migrations";
    const sql = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => readFileSync(join(dir, d.name, "migration.sql"), "utf8")).join("\n");
    expect(sql).toContain('CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt")');
  });
});
