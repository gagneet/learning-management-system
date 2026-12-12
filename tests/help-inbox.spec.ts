// @featuretrace:help-inbox — E2E: tutor and supervisor help inboxes — scope, filters, sort, empty states, tile links.
// Layer: test
// Data flow: browser → /dashboard/{tutor,supervisor}/help?… → HelpRequestList → /help/[id]
// Related: components/help/HelpRequestList.tsx
import { test, expect } from "@playwright/test";
import type { HelpRequestStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { login, USERS } from "./helpers/login";

test.describe.configure({ mode: "serial", timeout: 90_000 });

const TAG = `e2e-inbox-${Date.now()}`; // every request this file makes carries it, so searches find only ours
const OPEN = ["PENDING", "ACKNOWLEDGED", "IN_PROGRESS"] as const;
const made: string[] = [];
const ids: Partial<Record<"mine" | "silent" | "resolved" | "otherTutor" | "otherCentre", string>> = {};

async function make(
  where: Prisma.StudentSessionEnrollmentWhereInput,
  data: { message: string | null; status?: HelpRequestStatus; createdAt?: Date; acknowledgedAt?: Date; resolvedAt?: Date; centreId?: string },
): Promise<string | undefined> {
  const e = await prisma.studentSessionEnrollment.findFirst({
    where: { ...where, ...(!data.status || OPEN.includes(data.status as (typeof OPEN)[number]) ? { helpRequests: { none: { status: { in: [...OPEN] } } } } : {}) },
    select: { id: true, studentId: true, sessionId: true, session: { select: { centreId: true } } },
  });
  if (!e) return undefined;
  const r = await prisma.helpRequest.create({
    data: { studentId: e.studentId, sessionId: e.sessionId, enrollmentId: e.id, centreId: e.session.centreId, ...data },
  });
  made.push(r.id);
  return r.id;
}

test.beforeAll(async () => {
  const sup = await prisma.user.findUniqueOrThrow({ where: { email: USERS.supervisor[0] }, select: { centerId: true } });
  const teacherSession = { session: { tutor: { email: USERS.teacher[0] } } };
  // closeHelpForEndedSessions cancels open requests on ended sessions (proxy.ts, once a minute): open ones go on a session still to come.
  const comingSession = { session: { tutor: { email: USERS.teacher[0] }, status: { in: ["LIVE", "SCHEDULED"] }, endTime: { gt: new Date() } } } satisfies Prisma.StudentSessionEnrollmentWhereInput;
  // student4/room4: other specs open requests for student, student2 and student3 in parallel (one open per session).
  ids.mine = await make({ ...comingSession, student: { email: "student4@lms.com" } }, { message: `${TAG} fractions` });
  ids.silent = await make({ ...comingSession, student: { email: "room4@lms.com" } }, { message: null });
  const ago = (min: number) => new Date(Date.now() - min * 60_000);
  ids.resolved = await make(teacherSession, {
    message: `${TAG} resolved`, status: "RESOLVED", createdAt: ago(60), acknowledgedAt: ago(50), resolvedAt: ago(0),
  });
  // Closed, so teacher2 can still show "All clear" and nothing clashes with open requests elsewhere.
  const closed = { status: "RESOLVED", resolvedAt: ago(0) } as const;
  ids.otherTutor = await make({ session: { tutor: { email: USERS.teacher2[0] } } }, { message: `${TAG} other tutor`, ...closed });
  // The inbox scopes on HelpRequest.centreId; with no enrolment in a second centre, stamp one with that centre's id.
  const otherCentre = await prisma.center.findFirst({ where: { id: { not: sup.centerId ?? "" } }, select: { id: true } });
  if (otherCentre) ids.otherCentre = await make({}, { message: `${TAG} other centre`, ...closed, centreId: otherCentre.id });
});

test.afterAll(async () => {
  await prisma.auditEvent.deleteMany({ where: { resourceType: "HelpRequest", resourceId: { in: made } } });
  await prisma.helpRequest.deleteMany({ where: { id: { in: made } } });
});

const search = (base: string, extra = "") => `${base}?q=${TAG}&status=all${extra}`;

test("negative: a tutor sees only their own sessions' requests", async ({ page }) => {
  expect(ids.mine, "seed must give teacher@ an enrolment in a session still to come").toBeTruthy();
  expect(ids.otherTutor, "seed must give teacher2@ an enrolment").toBeTruthy();
  await login(page, "teacher");
  await page.goto(search("/dashboard/tutor/help"));
  const queue = page.getByRole("region", { name: "Help queue" }); // template D: the selected request also shows on the right
  await expect(queue.getByText(`${TAG} fractions`)).toBeVisible();
  await expect(page.getByText(`${TAG} other tutor`)).toHaveCount(0);
});

test("negative: a supervisor sees none of another centre's requests", async ({ page }) => {
  expect(ids.otherCentre, "seed must provide a second centre").toBeTruthy();
  await login(page, "supervisor");
  await page.goto(search("/dashboard/supervisor/help"));
  await expect(page.getByText(`${TAG} fractions`)).toBeVisible();
  await expect(page.getByText(`${TAG} other centre`)).toHaveCount(0);
});

test("negative: an unknown status falls back to open", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/help?status=BOGUS&sort=password&page=abc");
  await expect(page.getByLabel("Status")).toHaveValue("open");
  await expect(page.getByLabel("Sort by")).toHaveValue("created");
});

test("positive: default view is open requests, waited longest first; a row opens its detail", async ({ page }) => {
  expect(ids.mine, "seed must give teacher@ an enrolment in a session still to come").toBeTruthy();
  await login(page, "teacher");
  await page.goto(`/dashboard/tutor/help?q=${TAG}`);
  await expect(page.getByRole("status").filter({ hasText: "request" })).toHaveText("1 request");
  await expect(page.getByText(`${TAG} resolved`)).toHaveCount(0);
  // The longest wait is selected on the right straight away; the row (one link) opens its own page.
  await expect(page.getByRole("region", { name: "Selected item" })).toContainText(`${TAG} fractions`);
  await page.getByRole("listitem").filter({ hasText: `${TAG} fractions` }).getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`/dashboard/tutor/help/${ids.mine}$`));
  await expect(page.getByRole("region", { name: "Selected item" })).toContainText(`${TAG} fractions`);
  await page.getByRole("link", { name: "Help Requests" }).first().click(); // crumb back to the inbox
  await expect(page).toHaveURL(/\/dashboard\/tutor\/help$/);
});

test("positive: filter Helped + newest first, via the form", async ({ page }) => {
  expect(ids.resolved, "seed must give teacher@ an enrolment").toBeTruthy();
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/help");
  await page.getByLabel("Search student or message").fill(TAG);
  await page.getByLabel("Status").selectOption("RESOLVED");
  await page.getByLabel("Order").selectOption("desc");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/status=RESOLVED/);
  await expect(page.getByRole("status").filter({ hasText: "request" })).toHaveText("1 request");
  await expect(page.getByRole("listitem")).toContainText([`${TAG} resolved`]);
});

test("edge: a request with no message and no exercise still renders", async ({ page }) => {
  expect(ids.silent, "seed must give room4@ an enrolment in a session of teacher@ still to come").toBeTruthy();
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/help?sort=created&dir=desc");
  await expect(page.getByRole("listitem").filter({ hasText: "No message — just asked for help." }).first().getByRole("link")).toBeVisible();
});

test("edge: no matches offers Clear; a tutor with nothing open sees All clear", async ({ page }) => {
  await login(page, "teacher2");
  await page.goto("/dashboard/tutor/help?q=zz-no-such-request-zz");
  await expect(page.getByText("No matches.")).toBeVisible();
  await page.getByRole("link", { name: "Clear search and filters" }).click();
  await expect(page).toHaveURL(/\/dashboard\/tutor\/help$/);
  const open = await prisma.helpRequest.count({ where: { status: { in: [...OPEN] }, session: { tutor: { email: USERS.teacher2[0] } } } });
  test.skip(open > 0, "teacher2 has open requests");
  await expect(page.getByText("All clear — nobody is waiting for help.")).toBeVisible();
  await page.getByRole("link", { name: "See helped requests" }).click();
  await expect(page.getByLabel("Status")).toHaveValue("RESOLVED");
});

test("positive: supervisor sees response times, and the tiles link to filtered lists", async ({ page }) => {
  expect(ids.resolved, "seed must give teacher@ an enrolment").toBeTruthy();
  await login(page, "supervisor");
  await page.goto(search("/dashboard/supervisor/help", "&status=RESOLVED"));
  await expect(page.getByRole("listitem").filter({ hasText: `${TAG} resolved` })).toContainText("Acknowledged in 10 min · Resolved in 1 h");
  await page.goto("/dashboard/supervisor/help");
  await page.getByRole("link", { name: /Median time to acknowledge today/ }).click();
  await expect(page).toHaveURL(/status=all&from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}$/);
  await expect(page.getByLabel("Status")).toHaveValue("all");
  await page.getByRole("link", { name: /Open now/ }).click();
  await expect(page.getByLabel("Status")).toHaveValue("open");
});

test("dashboard cards lead to the inbox", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard");
  await page.getByRole("link", { name: /Help Requests/ }).first().click();
  await expect(page).toHaveURL(/\/dashboard\/tutor\/help$/);
});
