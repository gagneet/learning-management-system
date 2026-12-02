// @featuretrace:assessor-queue — E2E: the Assessor signs in to the marking queue; other roles can't open it.
// Layer: test
// Related: app/dashboard/assessor/page.tsx
//          app/api/v1/marking-queue/route.ts
import { test, expect } from "@playwright/test";
import { login } from "./helpers/login";

test("positive: an assessor lands on the marking queue in the staff shell", async ({ page }) => {
  await login(page, "assessor");
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/dashboard\/assessor$/);
  await expect(page.getByRole("heading", { level: 1, name: "Marking queue" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Filter by type" }).getByRole("link")).toHaveCount(4);
  await expect(page.getByRole("complementary", { name: "Sidebar" })).toContainText("Assessor");
  // With nothing selected to mark there is no Release button; with an item the rubric needs every score first.
  const rows = page.getByTestId("queue-row");
  if ((await rows.count()) > 0) {
    await expect(page.getByRole("button", { name: /Release & next/ })).toBeDisabled();
  }
});

test("positive: the queue API answers the assessor with counts and KPIs", async ({ page }) => {
  await login(page, "assessor");
  const res = await page.request.get("/api/v1/marking-queue");
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body).toHaveProperty("counts.All");
  expect(body).toHaveProperty("kpis.waiting");
});

test("negative: a tutor can't open the assessor queue", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/assessor");
  await expect(page).not.toHaveURL(/\/dashboard\/assessor/);
  expect((await page.request.get("/api/v1/marking-queue")).status()).toBe(403);
});
