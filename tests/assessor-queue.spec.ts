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

test("positive: the assessor's sub-pages are in the sidebar and each opens with its heading", async ({ page }) => {
  await login(page, "assessor");
  for (const [href, h1] of [
    ["/dashboard/assessor/promotions", "Promotion tests"],
    ["/dashboard/assessor/moderation", "Moderation"],
    ["/dashboard/assessor/rubrics", "Rubrics"],
    ["/dashboard/assessor/turnaround", "My turnaround"],
  ] as const) {
    await page.goto("/dashboard/assessor");
    await expect(page.getByRole("complementary", { name: "Sidebar" }).locator(`a[href='${href}']`)).toHaveCount(1);
    await page.goto(href);
    await expect(page.getByRole("heading", { level: 1, name: h1 })).toBeVisible();
  }
  // Promotion tests is a filtered queue: no type pills.
  await page.goto("/dashboard/assessor/promotions");
  await expect(page.getByRole("navigation", { name: "Filter by type" })).toHaveCount(0);
});

test("negative: a tutor can't open the assessor's sub-pages", async ({ page }) => {
  await login(page, "teacher");
  for (const href of ["/dashboard/assessor/promotions", "/dashboard/assessor/moderation", "/dashboard/assessor/rubrics", "/dashboard/assessor/turnaround"]) {
    await page.goto(href);
    await expect(page).not.toHaveURL(new RegExp(href));
  }
});
