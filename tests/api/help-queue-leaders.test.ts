// @featuretrace:help-queue — AUD-simplify-8 (M6): one help queue. The supervisor page is HelpQueue with the leader roles:
// centre-wide rows with response times and the KPI tiles; tutors keep their own-session queue.
// Layer: test
// Data flow: tests → app/dashboard/supervisor/help/page.tsx → HelpQueue → helpInboxWhere (mocked prisma) · canReadStudentRecord
// Related: components/help/HelpQueue.tsx, components/help/HelpQueueRow.tsx, lib/help-inbox.ts
import { renderToStaticMarkup } from "react-dom/server";
import type { Mock } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/supervisor/help",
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
vi.mock("@/lib/tutor-student-access", () => ({ canReadStudentRecord: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { helpRequest: { count: vi.fn(), findMany: vi.fn() } } }));

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loadHelpRequest } from "@/lib/help-detail";
import { canReadStudentRecord } from "@/lib/tutor-student-access";
import { responseTimes } from "@/lib/help-inbox";
import HelpQueue from "@/components/help/HelpQueue";
import SupervisorHelpPage from "@/app/dashboard/supervisor/help/page";
import SupervisorHelpRequestPage from "@/app/dashboard/supervisor/help/[id]/page";

const as = (role: string, id = "u1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId: "c1", name: "Sue" } });
const asked = new Date("2026-12-10T05:00:00Z");
const row = {
  id: "h1", status: "RESOLVED", priority: "HIGH", message: "Stuck on fractions", createdAt: asked,
  acknowledgedAt: new Date(asked.getTime() + 10 * 60_000), resolvedAt: new Date(asked.getTime() + 60 * 60_000),
  student: { name: "Ava Smith" }, session: { title: "Maths group" }, exercise: null,
};
const loaded = {
  req: { ...row, centreId: "c1", studentId: "s1", enrollmentId: null, responseText: null, session: { id: "sess1", title: "Maths group", startTime: asked, tutorId: "t2", centreId: "c1", tutor: { name: "Priya Nair" } } },
  events: [],
};
type Rendered = React.ReactElement<Parameters<typeof HelpQueue>[0], typeof HelpQueue>;
/** A route page returns <HelpQueue …/> (async); call it so the test sees its redirects and markup. */
const page = async (el: Promise<React.ReactElement>) => {
  const { type, props } = (await el) as Rendered;
  return type(props);
};
const html = async (el: Promise<React.ReactElement>) => renderToStaticMarkup(await el);

beforeEach(() => {
  vi.clearAllMocks();
  (prisma.helpRequest.count as Mock).mockResolvedValue(0);
  (prisma.helpRequest.findMany as Mock).mockResolvedValue([]);
  (loadHelpRequest as Mock).mockResolvedValue(null);
  (canReadStudentRecord as Mock).mockResolvedValue(true);
});

describe("negative", () => {
  it("a TEACHER on /dashboard/supervisor/help goes to their dashboard", async () => {
    as("TEACHER");
    await expect(page(SupervisorHelpPage({ searchParams: Promise.resolve({}) }))).rejects.toThrow("REDIRECT /dashboard");
    await expect(page(SupervisorHelpRequestPage({ params: Promise.resolve({ id: "h1" }), searchParams: Promise.resolve({}) }))).rejects.toThrow("REDIRECT /dashboard");
  });
  it("a request the viewer may not read (own-only tutor, another tutor's student) opens the list like a gone one", async () => {
    as("TEACHER");
    (loadHelpRequest as Mock).mockResolvedValue(loaded);
    (canReadStudentRecord as Mock).mockResolvedValue(false);
    await expect(HelpQueue({ basePath: "/dashboard/tutor/help", allowedRoles: ["TEACHER"], searchParams: {}, selectedId: "h1" })).rejects.toThrow("REDIRECT /dashboard/tutor/help?gone=1");
  });
});

describe("positive", () => {
  it("the supervisor sees the centre's requests, response times, the KPI tiles and the tutor's name", async () => {
    as("CENTER_SUPERVISOR");
    (prisma.helpRequest.count as Mock).mockResolvedValue(1);
    (prisma.helpRequest.findMany as Mock).mockImplementation(async (args: { select: Record<string, unknown> }) =>
      args.select.id ? [row] : [{ createdAt: asked, acknowledgedAt: row.acknowledgedAt }]);
    (loadHelpRequest as Mock).mockResolvedValue(loaded);
    const out = await html(page(SupervisorHelpPage({ searchParams: Promise.resolve({}) })));
    const where = (prisma.helpRequest.findMany as Mock).mock.calls[0][0].where;
    expect(where).toMatchObject({ centreId: "c1" });
    expect(where.session).toBeUndefined(); // not held to own sessions
    expect(out).toContain("Acknowledged in 10 min · Resolved in 1 h");
    expect(out).toContain("Open now");
    expect(out).toContain("Median time to acknowledge today");
    expect(out).toContain("10 min");
    expect(out).toContain("Priya Nair");
    expect(out).toContain('href="/dashboard/supervisor/help/h1"');
  });
  it("the tutor sees own-session requests, without the centre tiles or response times", async () => {
    as("TEACHER", "t1");
    (prisma.helpRequest.count as Mock).mockResolvedValue(1);
    (prisma.helpRequest.findMany as Mock).mockResolvedValue([row]);
    const out = await html(HelpQueue({ basePath: "/dashboard/tutor/help", allowedRoles: ["TEACHER"], searchParams: {} }));
    expect((prisma.helpRequest.findMany as Mock).mock.calls[0][0].where).toMatchObject({ centreId: "c1", session: { tutorId: "t1" } });
    expect(out).not.toContain("Open now");
    expect(out).not.toContain("Acknowledged in");
  });
  it("the supervisor's [id] page shows the queue with that request selected", async () => {
    as("CENTER_ADMIN");
    (loadHelpRequest as Mock).mockResolvedValue(loaded);
    const out = await html(page(SupervisorHelpRequestPage({ params: Promise.resolve({ id: "h1" }), searchParams: Promise.resolve({}) })));
    expect(out).toContain("Ava Smith asked for help");
    expect(out).toContain("Timeline");
  });
});

describe("edge", () => {
  it("an empty supervisor queue shows the empty state with a 'See helped requests' link", async () => {
    as("CENTER_SUPERVISOR");
    const out = await html(page(SupervisorHelpPage({ searchParams: Promise.resolve({}) })));
    expect(out).toContain("All clear — nobody is waiting for help.");
    expect(out).toContain('href="/dashboard/supervisor/help?status=RESOLVED&amp;sort=created&amp;dir=desc"');
    expect(out).toContain("See helped requests");
  });
  it("response times say — for a step not yet reached", () => {
    expect(responseTimes({ createdAt: asked, acknowledgedAt: null, resolvedAt: null })).toBe("Acknowledged — · Resolved —");
  });
});
