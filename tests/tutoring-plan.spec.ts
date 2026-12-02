// @featuretrace:tutoring-plan — E2E: a tutor plans a session for two students and adjusts the generated plans.
// Layer: test
// Data flow: tutor browser → planner → POST sessions/manage → session page PlanEditor → PATCH plan-items (centre-scoped)
// Related: components/tutoring/PlanSessionForm.tsx
//          components/tutoring/PlanEditor.tsx
import { test, expect } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { login } from "./helpers/login";

const TITLE = `E2E plan ${Date.now()}`;

test.afterAll(async () => {
  await prisma.session.deleteMany({ where: { title: TITLE } });
});

test("tutor plans a two-student session and reorders a plan item", async ({ page }) => {
  test.setTimeout(180_000);
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/planner"); // the planner opens straight on the plan-a-session workspace

  const form = page.getByRole("form", { name: "Plan a session" });
  await form.getByLabel("Session name").fill(TITLE);
  await form.getByLabel(/^Starts/).fill("2027-02-02T16:00");
  await form.getByLabel("Length (minutes)").fill("60");
  const students = form.getByRole("checkbox");
  await students.nth(0).check();
  await students.nth(1).check();
  await expect(form.getByText(/Students \(2 of/)).toBeVisible();
  // the plan items column previews each student's three blocks before the session exists
  await expect(form.getByRole("region", { name: "Plan items" }).getByRole("listitem")).toHaveCount(6);
  await form.getByRole("button", { name: "Create session and plans" }).click();

  await page.waitForURL(/\/dashboard\/tutor\/sessions\/[^/]+$/, { timeout: 60_000 });
  const plans = page.getByRole("region", { name: /^Plan for / });
  await expect(plans).toHaveCount(2);
  // each student: computer, with tutor, written — tutor-led blocks at different times
  await expect(page.getByTestId("plan-item")).toHaveCount(6);
  const tutorTimes = await page
    .getByTestId("plan-item")
    .filter({ hasText: "With tutor" })
    .evaluateAll((items) => items.map((li) => li.querySelector("span")?.textContent ?? ""));
  expect(new Set(tutorTimes).size).toBe(2);

  // move the first student's second item up
  const first = plans.first();
  const secondTitle = (await first.getByTestId("plan-item").nth(1).locator("span").nth(2).textContent()) ?? "";
  await first.getByTestId("plan-item").nth(1).getByRole("button", { name: /up$/ }).click();
  await expect(first.getByTestId("plan-item").first()).toContainText(secondTitle.trim());

  const session = await prisma.session.findFirst({ where: { title: TITLE }, select: { startTime: true } });
  expect(session?.startTime.toISOString()).toBe("2027-02-02T05:00:00.000Z"); // 4pm AEDT
});
