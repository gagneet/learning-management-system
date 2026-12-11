// @featuretrace:tutoring-console — My Day leads the tutor to where the work is: tiles link to their lists,
// each help request opens its detail page (which links on to the live console).
// Layer: test
// Related: app/dashboard/tutor/_home/MyDayClient.tsx, components/help/HelpRequestDetailPage.tsx
import { test, expect } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { login, USERS } from "./helpers/login";

test.describe.configure({ mode: "serial", timeout: 90_000 }); // first login compiles pages

// Other specs resolve seeded requests, so make sure this one has a request to check.
let ownRequestId: string | null = null;
test.beforeAll(async () => {
  const enrolment = await prisma.studentSessionEnrollment.findFirst({
    where: {
      // student3: help-requests.spec.ts uses student and student2, and the files run in parallel.
      student: { email: USERS.student3[0] },
      // closeHelpForEndedSessions cancels open requests on ended sessions (proxy.ts, once a minute): use one still to come.
      session: { tutor: { email: USERS.teacher[0] }, status: { in: ["LIVE", "SCHEDULED"] }, endTime: { gt: new Date() } },
      helpRequests: { none: { status: { in: ["PENDING", "ACKNOWLEDGED", "IN_PROGRESS"] } } },
    },
    select: { id: true, studentId: true, sessionId: true, session: { select: { centreId: true } } },
  });
  if (!enrolment) return;
  const req = await prisma.helpRequest.create({
    data: {
      studentId: enrolment.studentId,
      sessionId: enrolment.sessionId,
      enrollmentId: enrolment.id,
      centreId: enrolment.session.centreId,
      message: "my-day-links spec",
    },
  });
  ownRequestId = req.id;
});

test.afterAll(async () => {
  if (ownRequestId) await prisma.helpRequest.delete({ where: { id: ownRequestId } });
});

test.beforeEach(async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor");
});

test("the four summary tiles are links to their lists", async ({ page }) => {
  const tiles = page.getByRole("region", { name: "Today at a glance" });
  for (const [name, href] of [
    [/Sessions today/, "/dashboard/tutor/my-day"],
    [/Help requests/, "/dashboard/tutor/help"],
    [/To mark/, "/dashboard/tutor/marking"],
    [/Need attention/, "/dashboard/tutor/students"],
  ] as const) {
    await expect(tiles.getByRole("link", { name })).toHaveAttribute("href", href);
  }
});

test("Help Requests tile opens the help inbox (open requests)", async ({ page }) => {
  await page.getByRole("region", { name: "Today at a glance" }).getByRole("link", { name: /Help requests/ }).click();
  await expect(page).toHaveURL(/\/dashboard\/tutor\/help$/);
  await expect(page.getByRole("heading", { level: 1, name: "Help requests" })).toBeVisible();
  await expect(page.getByLabel("Status")).toHaveValue("open");
});

test("the tutor Home shows the same My Day (merged, same URL)", async ({ page }) => {
  await page.goto("/dashboard/tutor");
  await expect(page).toHaveURL(/\/dashboard\/tutor$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Good (morning|afternoon|evening)/);
  await expect(page.getByRole("region", { name: "Today at a glance" }).getByRole("link")).toHaveCount(4);
});

test("every help request opens its detail page", async ({ page }) => {
  const list = page.locator("#help-requests");
  const items = list.getByRole("listitem");
  const links = list.locator('a[href^="/dashboard/tutor/help/"]');
  expect(ownRequestId, "no enrolment for the demo teacher to attach a help request to").not.toBeNull();
  await expect(items).not.toHaveCount(0);
  await expect(links).toHaveCount(await items.count());
  for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""))) {
    expect(href).toMatch(/^\/dashboard\/tutor\/help\/[^/?#]+$/);
  }
});
