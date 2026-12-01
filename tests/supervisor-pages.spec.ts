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

  test("should show Quick Actions section", async ({ page }) => {
    await page.goto("/dashboard/supervisor");
    await expect(page.getByText("Quick Actions")).toBeVisible();
  });

  test("centre overview shows an unpaid-invoice count, no dollar figures (D5)", async ({ page }) => {
    await page.goto("/dashboard/supervisor");
    await expect(page.getByText("Centre at a glance")).toBeVisible();
    await expect(page.getByText("Unpaid invoices")).toBeVisible();
    await expect(page.getByText(/Outstanding \(\d+ invoices\)/)).toHaveCount(0);
    await expect(page.getByText("Paid this month")).toHaveCount(0);
  });
});

test.describe("Centre admin overview", () => {
  test("shows outstanding and paid totals from invoices and payments", async ({ page }) => {
    await loginAsCenterAdmin(page);
    await page.goto("/dashboard/supervisor");
    await expect(page.getByText(/Outstanding \(\d+ invoices\)/)).toBeVisible();
    await expect(page.getByText("Paid this month")).toBeVisible();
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

// ─── Supervisor Action Cards Navigation ──────────────────────────────────────

test.describe("Supervisor Action Cards", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsSupervisor(page);
    await page.goto("/dashboard/supervisor");
  });

  test("should show Manage Users action card", async ({ page }) => {
    const card = page.getByRole("link", { name: /Manage Users/i }).first();
    await expect(card).toBeVisible();
  });

  test("should show Class Assessment action card", async ({ page }) => {
    const card = page.getByRole("link", { name: /Class Assessment/i }).first(); // /admin/classes is centre-admin only
    await expect(card).toBeVisible();
  });

  test("should show Support Tickets action card", async ({ page }) => {
    const card = page.getByRole("link", { name: /Support Tickets/i }).first();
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
