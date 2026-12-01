// @featuretrace:tutoring-console — My Day leads the tutor to where the work is: tiles link to their lists,
// each help request opens the live console focused on that student.
// Layer: test
// Related: app/dashboard/tutor/my-day/MyDayClient.tsx, app/dashboard/tutor/sessions/[id]/live/page.tsx
import { test, expect } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { login, USERS } from "./helpers/login";

test.describe.configure({ mode: "serial" });

// Other specs resolve seeded requests, so make sure this one has a request to check.
let ownRequestId: string | null = null;
test.beforeAll(async () => {
  const enrolment = await prisma.studentSessionEnrollment.findFirst({
    where: {
      session: { tutor: { email: USERS.teacher[0] } },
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
  await page.goto("/dashboard/tutor/my-day");
});

test("the four summary tiles are links to their lists", async ({ page }) => {
  const tiles = page.getByRole("region", { name: "Today at a glance" });
  for (const [name, href] of [
    [/Sessions Today/, "#todays-sessions"],
    [/Help Requests/, "#help-requests"],
    [/Pending Marking/, "/dashboard/tutor/marking"],
    [/Need Attention/, "/dashboard/tutor/students"],
  ] as const) {
    await expect(tiles.getByRole("link", { name })).toHaveAttribute("href", href);
  }
});

test("Help Requests tile jumps to the help list", async ({ page }) => {
  await page.getByRole("link", { name: /Help Requests/ }).first().click();
  await expect(page).toHaveURL(/#help-requests$/);
  await expect(page.locator("#help-requests")).toBeInViewport();
});

test("every help request opens the live console for its session, focused on the student", async ({ page }) => {
  const list = page.locator("#help-requests");
  const items = list.getByRole("listitem");
  const links = list.getByRole("link", { name: /Help / });
  expect(ownRequestId, "no enrolment for the demo teacher to attach a help request to").not.toBeNull();
  await expect(items).not.toHaveCount(0);
  await expect(links).toHaveCount(await items.count());
  for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""))) {
    expect(href).toMatch(/^\/dashboard\/tutor\/sessions\/[^/]+\/live(\?focus=[^&]+)?$/);
  }
});
