// @featuretrace:notifications — NOT-10: opening a notice whose item is gone or already dealt with says so in the page; the bell shows "Done".
// Layer: test
// Data flow: tests → lib/help-requests.ts helpDealtWith · lib/approvals.ts approvalDealtWith · HelpQueue (gone → list) · NotificationItem (global)
// Related: components/help/HelpQueue.tsx
//          app/dashboard/supervisor/governance/approvals/page.tsx
//          components/NotificationBell.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Mock } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/tutor/help",
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }),
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/academic/route-helpers", async () => ({
  ...(await vi.importActual<object>("@/lib/academic/route-helpers")),
  centreTimezone: vi.fn().mockResolvedValue("Australia/Sydney"),
}));
vi.mock("@/lib/help-detail", () => ({ loadHelpRequest: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { helpRequest: { count: vi.fn(async () => 0), findMany: vi.fn(async () => []) } } }));

import { auth } from "@/lib/auth";
import { loadHelpRequest } from "@/lib/help-detail";
import { HELP_GONE, helpDealtWith, helpTimeline } from "@/lib/help-requests";
import { APPROVAL_GONE, approvalDealtWith } from "@/lib/approvals";
import { SESSION_GONE } from "@/lib/tutoring/run-sheet";
import { NotificationItem } from "@/components/NotificationBell";
import HelpQueue from "@/components/help/HelpQueue";
import type { Notification } from "@/lib/notifications";

const TZ = "Australia/Sydney";
const at = new Date("2026-12-10T05:30:00Z"); // 4:30 pm in Sydney
const req = (status: "PENDING" | "ACKNOWLEDGED" | "RESOLVED" | "CANCELLED") => ({
  status, createdAt: new Date("2026-12-10T05:00:00Z"), acknowledgedAt: null, resolvedAt: status === "RESOLVED" ? at : null, student: { name: "Sam" },
});
const note = (over: Partial<Notification> = {}): Notification => ({
  id: "n1", type: "HELP_REQUEST", userId: "u1", title: "Help requested", message: "Sam needs help in Maths.",
  link: "/dashboard/tutor/help/h1", read: true, priority: "URGENT", createdAt: new Date("2026-12-10T01:00:00Z"), ...over,
});

describe("negative: a live item shows no banner and no Done", () => {
  it("an open help request (Waiting, On my way) is not 'dealt with'", () => {
    for (const s of ["PENDING", "ACKNOWLEDGED"] as const) expect(helpDealtWith(s, helpTimeline(req(s), []), TZ)).toBeNull();
  });
  it("a waiting approval is not 'dealt with'", () => {
    expect(approvalDealtWith({ status: "PENDING", approvedByName: null, approvedAt: null }, TZ)).toBeNull();
  });
  it("a notice the reader merely read shows no Done; an unsettled urgent one keeps its severity word", () => {
    const html = renderToStaticMarkup(h(NotificationItem, { n: note(), onOpen: () => {} }));
    expect(html).not.toContain("Done");
    expect(html).toContain("Urgent");
  });
  it("an open request selected from the list has no gone banner (no redirect)", async () => {
    (auth as Mock).mockResolvedValue({ user: { id: "t1", role: "TEACHER", centerId: "c1" } });
    (loadHelpRequest as Mock).mockResolvedValue(null);
    expect(renderToStaticMarkup(await HelpQueue({ basePath: "/dashboard/tutor/help", allowedRoles: ["TEACHER"], searchParams: {} }))).not.toContain(HELP_GONE);
  });
});

describe("positive", () => {
  it("a helped request: 'Already dealt with: resolved by {name} at {time}' in the centre's zone", () => {
    const steps = helpTimeline(req("RESOLVED"), [{ userName: "Priya Nair", createdAt: at, afterState: { status: "RESOLVED" } }]);
    expect(helpDealtWith("RESOLVED", steps, TZ)).toBe("Already dealt with: resolved by Priya Nair at 10 Dec 2026, 4:30 pm.");
  });
  it("a decided approval names the decider and the time", () => {
    expect(approvalDealtWith({ status: "APPROVED", approvedByName: "Sue Lee", approvedAt: at }, TZ)).toBe("Already dealt with: approved by Sue Lee at 10 Dec 2026, 4:30 pm.");
    expect(approvalDealtWith({ status: "REJECTED", approvedByName: "Sue Lee", approvedAt: at }, TZ)).toContain("declined by Sue Lee");
  });
  it("a settled notice shows Done: an icon (hidden from screen readers) plus the word, instead of the severity", () => {
    const html = renderToStaticMarkup(h(NotificationItem, { n: note({ settledAt: at }), onOpen: () => {} }));
    expect(html).toContain("Done");
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"[^>]*>[\s\S]*Done/);
    expect(html).not.toContain("Urgent");
  });
  it("a help notice whose request is gone opens the list with ?gone=1, which shows the info banner text", async () => {
    (auth as Mock).mockResolvedValue({ user: { id: "t1", role: "TEACHER", centerId: "c1" } });
    (loadHelpRequest as Mock).mockResolvedValue(null);
    await expect(HelpQueue({ basePath: "/dashboard/tutor/help", allowedRoles: ["TEACHER"], searchParams: {}, selectedId: "gone-id" })).rejects.toThrow("REDIRECT /dashboard/tutor/help?gone=1");
    expect(HELP_GONE).toBe("This help request no longer exists. It may have been completed or removed.");
    const list = await HelpQueue({ basePath: "/dashboard/tutor/help", allowedRoles: ["TEACHER"], searchParams: { gone: "1" } });
    expect(renderToStaticMarkup(list)).toContain(HELP_GONE);
    expect(APPROVAL_GONE).toMatch(/^This approval request no longer exists\./);
    expect(SESSION_GONE).toMatch(/^This session no longer exists\./);
  });
});

describe("edge", () => {
  it("a request cancelled by the session ending (no person) has no 'by'; an expired approval names nobody", () => {
    expect(helpDealtWith("CANCELLED", helpTimeline(req("CANCELLED"), []), TZ)).toBe("Already dealt with: cancelled.");
    expect(approvalDealtWith({ status: "EXPIRED", approvedByName: "x", approvedAt: null }, TZ)).toBe("Already dealt with: expired.");
  });
  it("another centre's request is treated like a gone one (same redirect, ids aren't confirmable)", async () => {
    (auth as Mock).mockResolvedValue({ user: { id: "t1", role: "TEACHER", centerId: "c1" } });
    (loadHelpRequest as Mock).mockResolvedValue({ req: { centreId: "c2" }, events: [] });
    await expect(HelpQueue({ basePath: "/dashboard/tutor/help", allowedRoles: ["TEACHER"], searchParams: {}, selectedId: "x" })).rejects.toThrow("REDIRECT /dashboard/tutor/help?gone=1");
  });
});
