// @featuretrace:help-request — E2E: a help request opens from My Day / the student's list; staff act on it, the student sees it.
// Layer: test
// Data flow: tutor/student browser → /dashboard/{tutor,student}/help/[id] → PATCH /api/academic/help-requests/[id]
// Related: components/help/HelpRequestDetailPage.tsx, components/help/HelpRequestActions.tsx
import { test, expect } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { login, USERS } from "./helpers/login";

test.describe.configure({ mode: "serial", timeout: 90_000 }); // first login compiles pages

const OPEN = ["PENDING", "ACKNOWLEDGED", "IN_PROGRESS"] as const;
let mine: string | null = null; // student@lms.com, in a teacher@lms.com session
let others: string | null = null; // another student's request, same centre

async function openRequest(email: string, message: string): Promise<string | null> {
  const e = await prisma.studentSessionEnrollment.findFirst({
    where: {
      student: { email },
      // The unique index is per student and session, and some seeded requests have no enrolment: check the session too.
      // closeHelpForEndedSessions cancels open requests on ended sessions (proxy.ts, once a minute): use one still to come.
      session: { tutor: { email: USERS.teacher[0] }, status: { in: ["LIVE", "SCHEDULED"] }, endTime: { gt: new Date() }, helpRequests: { none: { status: { in: [...OPEN] }, student: { email } } } },
      helpRequests: { none: { status: { in: [...OPEN] } } },
    },
    select: { id: true, studentId: true, sessionId: true, session: { select: { centreId: true } } },
  });
  if (!e) return null;
  const r = await prisma.helpRequest.create({
    data: { studentId: e.studentId, sessionId: e.sessionId, enrollmentId: e.id, centreId: e.session.centreId, message },
  });
  return r.id;
}

test.beforeAll(async () => {
  mine = await openRequest(USERS.student[0], "e2e: fractions question 3");
  others = await openRequest(USERS.student2[0], "e2e: someone else's request");
});

test.afterAll(async () => {
  const ids = [mine, others].filter((x): x is string => x !== null);
  await prisma.auditEvent.deleteMany({ where: { resourceType: "HelpRequest", resourceId: { in: ids } } });
  await prisma.helpRequest.deleteMany({ where: { id: { in: ids } } });
});

test("negative: a student opening another student's request is sent back to their own list", async ({ page }) => {
  expect(others, "seed must give student2@ an enrolment in a session of teacher@ still to come").toBeTruthy();
  await login(page, "student");
  await page.goto(`/dashboard/student/help/${others}`);
  await expect(page).toHaveURL(/\/dashboard\/student\/help$/);
});

test("negative: a parent cannot open the staff detail page", async ({ page }) => {
  expect(mine, "seed must give student@ an enrolment in a session of teacher@ still to come").toBeTruthy();
  await login(page, "parent1");
  await page.goto(`/dashboard/tutor/help/${mine}`);
  await expect(page).toHaveURL(/\/dashboard(\/parent)?$/);
});

test("negative: an unknown id (an old notification's link) opens the list with a banner, not a 404 (NOT-10)", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/help/does-not-exist");
  await expect(page).toHaveURL(/\/dashboard\/tutor\/help\?gone=1$/);
  await expect(page.getByTestId("help-gone")).toContainText("This help request no longer exists.");
});

test("positive: tutor opens the request from My Day, says 'On my way' and replies", async ({ page }) => {
  expect(mine, "seed must give student@ an enrolment in a session of teacher@ still to come").toBeTruthy();
  await login(page, "teacher");
  await page.goto("/dashboard/tutor");
  await page.locator(`#help-requests a[href="/dashboard/tutor/help/${mine}"]`).click();
  await expect(page).toHaveURL(new RegExp(`/dashboard/tutor/help/${mine}$`));
  // Template D: the queue on the left, this request selected in the middle, its steps on the right.
  await expect(page.getByRole("region", { name: "Selected item" }).getByText("e2e: fractions question 3")).toBeVisible();
  await expect(page.getByRole("link", { name: /Open in console/ })).toHaveAttribute("href", /\/live\?focus=/);

  const actions = page.getByRole("region", { name: "Actions" });
  await page.getByRole("button", { name: "On my way" }).click();
  await expect(actions.getByRole("status")).toContainText("Tutor on the way");
  await expect(page.getByRole("button", { name: "On my way" })).toHaveCount(0);
  await expect.poll(async () => (await prisma.helpRequest.findUnique({ where: { id: mine! } }))?.acknowledgedAt).not.toBeNull();

  await page.getByLabel("Reply to the student").fill("Draw the pizza first");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(actions.getByRole("status")).toContainText("Reply sent");
  await expect(page.getByRole("list", { name: "Timeline" })).toContainText("Tutor on the way");
});

test("positive: the student sees the reply and status, opening the card from their help page", async ({ page }) => {
  expect(mine, "seed must give student@ an enrolment in a session of teacher@ still to come").toBeTruthy();
  await login(page, "student");
  await page.goto("/dashboard/student/help");
  await page.locator(`a[href="/dashboard/student/help/${mine}"]`).click();
  await expect(page.getByText("Draw the pizza first")).toBeVisible();
  await expect(page.getByText("Tutor on the way").first()).toBeVisible();
  // Staff steps aren't offered to the student.
  await expect(page.getByRole("button", { name: "Helped" })).toHaveCount(0);
});

test("edge: the student cancels (with a confirm) and it moves under Closed", async ({ page }) => {
  expect(mine, "seed must give student@ an enrolment in a session of teacher@ still to come").toBeTruthy();
  await login(page, "student");
  await page.goto(`/dashboard/student/help/${mine}`);
  // 2.7.0: an in-page confirm (ConfirmButton), not the browser's dialog.
  await page.getByRole("button", { name: "Cancel request" }).click();
  await page.getByRole("button", { name: "Yes, cancel it" }).click();
  await expect(page.getByRole("region", { name: "Don't need help any more?" }).getByRole("status")).toContainText("Cancelled");
  await page.goto("/dashboard/student/help");
  await expect(page.getByRole("region", { name: /Closed/ }).locator(`a[href="/dashboard/student/help/${mine}"]`)).toBeVisible();
});

test("edge: a closed request offers no actions, even to staff", async ({ page }) => {
  expect(mine, "seed must give student@ an enrolment in a session of teacher@ still to come").toBeTruthy();
  await login(page, "teacher");
  await page.goto(`/dashboard/tutor/help/${mine}`);
  await expect(page.getByRole("button", { name: /On my way|Helping now|Helped/ })).toHaveCount(0);
  // A late reply is still allowed.
  await expect(page.getByRole("button", { name: "Send reply" })).toBeVisible();
});
