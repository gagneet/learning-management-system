import { test, expect, Page } from "@playwright/test";

/**
 * Supervisor Dashboard Pages Tests
 * Tests for CENTER_SUPERVISOR and CENTER_ADMIN dashboard pages.
 *
 * Prerequisites: npm run db:seed (demo data must exist)
 * Accounts:
 *   supervisor@lms.com / admin123   (CENTER_SUPERVISOR)
 *   centeradmin@lms.com / admin123  (CENTER_ADMIN)
 *   finance@lms.com / admin123      (FINANCE_ADMIN)
 */

async function loginAsSupervisor(page: Page) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByRole("textbox", { name: /Email Address/i }).fill("supervisor@lms.com");
  await page.getByRole("textbox", { name: /Password/i }).fill("admin123");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL("**/dashboard**", { timeout: 15000 });
}

async function loginAsCenterAdmin(page: Page) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByRole("textbox", { name: /Email Address/i }).fill("centeradmin@lms.com");
  await page.getByRole("textbox", { name: /Password/i }).fill("admin123");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL("**/dashboard**", { timeout: 15000 });
}

async function loginAsFinanceAdmin(page: Page) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByRole("textbox", { name: /Email Address/i }).fill("finance@lms.com");
  await page.getByRole("textbox", { name: /Password/i }).fill("admin123");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL("**/dashboard**", { timeout: 15000 });
}

// ─── Supervisor Main Dashboard ────────────────────────────────────────────────

test.describe("Supervisor Main Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsSupervisor(page);
  });

  test("should display supervisor dashboard", async ({ page }) => {
    await page.goto("/dashboard/supervisor");
    await expect(page).toHaveURL(/.*supervisor.*/);
    await expect(page.locator("body")).not.toContainText("404");
  });

  test("shows the analytics sections (the sidebar holds the old quick actions)", async ({ page }) => {
    await page.goto("/dashboard/supervisor");
    for (const name of ["Student progress vs. level", "Tutor utilisation", "Marking backlog", "At-risk students"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Manage Users" })).toBeVisible();
  });

  test("centre overview shows revenue, outstanding fees and the revenue chart when the centre allows it (D5)", async ({ page }) => {
    // The seeded centre has supervisorCanSeeMoney on; with it off the money is hidden (tests/api/supervisor-money.test.ts).
    await page.goto("/dashboard/supervisor");
    await expect(page.getByRole("region", { name: "Key figures" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Outstanding/ })).toHaveAttribute("href", /\/dashboard\/supervisor\/fees/);
    await expect(page.getByText("Revenue & outstanding fees")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Fees & Invoices" })).toBeVisible();
  });

  test("Export report downloads a CSV of the selected period, money included when the centre allows it", async ({ page }) => {
    await page.goto("/dashboard/supervisor?period=week");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Export report" }).click()]);
    expect(download.suggestedFilename()).toMatch(/^centre-overview-week-\d{4}-\d{2}-\d{2}\.csv$/);
    const { readFile } = await import("node:fs/promises");
    const csv = await readFile((await download.path())!, "utf8");
    expect(csv).toContain("Key figures");
    expect(csv).toContain("Tutor utilisation");
    expect(csv).toContain("Revenue & outstanding fees"); // supervisorCanSeeMoney is on in the seed
  });

  test("the Week / Term / Year switch is in the URL and changes the range", async ({ page }) => {
    await page.goto("/dashboard/supervisor");
    const period = page.getByRole("group", { name: "Period" });
    await expect(period.getByRole("link", { name: "Term" })).toHaveAttribute("aria-current", "true");
    await expect(page.getByText(/· Term [1-4] \d{4}( \(default NSW dates\))?$/)).toBeVisible();
    await period.getByRole("link", { name: "Week" }).click();
    await expect(page).toHaveURL(/\/dashboard\/supervisor\?period=week$/);
    await expect(period.getByRole("link", { name: "Week" })).toHaveAttribute("aria-current", "true");
    await expect(page.getByText(/· Week of \d{1,2} [A-Z][a-z]{2}$/)).toBeVisible();
    await period.getByRole("link", { name: "Year" }).click();
    await expect(page.getByText(/· \d{4}$/)).toBeVisible();
  });
});

test.describe("Centre admin overview", () => {
  test("shows outstanding and revenue totals from invoices and payments", async ({ page }) => {
    await loginAsCenterAdmin(page);
    await page.goto("/dashboard/supervisor");
    await expect(page.getByRole("link", { name: "Outstanding", exact: true })).toHaveAttribute("href", "/dashboard/supervisor/fees");
    await expect(page.getByRole("link", { name: /^Revenue, (this|last) term/ })).toHaveAttribute("href", "/dashboard/supervisor/transactions");
    await expect(page.getByRole("heading", { name: "Revenue & outstanding fees" })).toBeVisible();
  });

});

// ─── Supervisor Redirect Behaviours ──────────────────────────────────────────

test.describe("Supervisor sub-pages", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsSupervisor(page);
  });

  test("/dashboard/supervisor/transactions loads without 404", async ({ page }) => {
    await page.goto("/dashboard/supervisor/transactions");
    await expect(page.locator("body")).not.toContainText("404");
  });


  test("/dashboard/supervisor/tickets loads without 404", async ({ page }) => {
    await page.goto("/dashboard/supervisor/tickets");
    await expect(page.locator("body")).not.toContainText("404");
  });
});

// ─── Supervisor destinations (the sidebar replaced the action-card grid) ─────

test.describe("Supervisor Action Cards", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsSupervisor(page);
    await page.goto("/dashboard/supervisor");
  });

  test("should show Manage Users action card", async ({ page }) => {
    const card = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /Manage Users/i });
    await expect(card).toBeVisible();
  });

  test("should show Class Assessment action card", async ({ page }) => {
    const card = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /Class Assessment/i }); // /admin/classes is centre-admin only
    await expect(card).toBeVisible();
  });

  test("should show Support Tickets action card", async ({ page }) => {
    const card = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /Support Tickets/i });
    await expect(card).toBeVisible();
  });
});

// ─── Finance Admin Dashboard ──────────────────────────────────────────────────

test.describe("Finance Admin Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsFinanceAdmin(page);
  });

  test("should load finance admin dashboard without error", async ({ page }) => {
    await expect(page.locator("body")).not.toContainText("Error");
    await expect(page.locator("body")).not.toContainText("404");
  });

});
