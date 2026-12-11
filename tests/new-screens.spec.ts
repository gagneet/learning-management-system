import { test, expect, Page } from "@playwright/test";
import { skipTour } from "./helpers/login";

/**
 * Finance, tickets, governance, exercise player and catch-up screens.
 * Each page must render for the right role (no redirect away, no error page),
 * and list pages must link through to a working detail page.
 *
 * Prerequisites: npm run db:seed
 */

async function login(page: Page, email: string, password: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByRole("textbox", { name: /Email Address/i }).fill(email);
  await page.getByRole("textbox", { name: /Password/i }).fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL("**/dashboard**", { timeout: 60000 }); // dev server compiles on first hit
  await skipTour(page); // GD-3: the parent's first-visit tour is a modal that blocks clicks
}

async function expectRenders(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status(), `${path} status`).toBeLessThan(400);
  await expect(page).toHaveURL(new RegExp(path.replace(/[/]/g, "\\/") + "(\\?|$)"));
  const body = page.locator("body");
  await expect(body).not.toContainText("This page could not be found");
  await expect(body).not.toContainText("Application error");
  await expect(body).not.toContainText("Internal Server Error");
}

/** Open a list page, follow the first link matching `hrefPattern`, and check the detail renders. */
async function followFirst(page: Page, listPath: string, hrefPattern: RegExp) {
  await expectRenders(page, listPath);
  const links = page.locator("a[href]");
  const hrefs = await links.evaluateAll((els) => els.map((e) => e.getAttribute("href") || ""));
  const target = hrefs.find((h) => hrefPattern.test(h));
  expect(target, `a link matching ${hrefPattern} on ${listPath}`).toBeTruthy();
  await expectRenders(page, target!.split("?")[0]);
}

test.describe("Finance screens", () => {
  test("finance admin: fees, invoice detail, transactions", async ({ page }) => {
    await login(page, "finance@lms.com", "admin123");
    await followFirst(page, "/dashboard/supervisor/fees", /\/dashboard\/supervisor\/fees\/invoices\/[^/]+$/);
    await expectRenders(page, "/dashboard/supervisor/transactions");
  });

  test("parent: payments", async ({ page }) => {
    await login(page, "parent1@lms.com", "admin123");
    await expectRenders(page, "/dashboard/parent/payments");
  });

  test("student cannot open finance screens", async ({ page }) => {
    await login(page, "student@lms.com", "student123");
    await page.goto("/dashboard/supervisor/fees");
    await expect(page).not.toHaveURL(/\/dashboard\/supervisor\/fees/);
  });
});

test.describe("Ticket screens", () => {
  test("centre admin: list and detail", async ({ page }) => {
    await login(page, "centeradmin@lms.com", "admin123");
    await followFirst(page, "/dashboard/supervisor/tickets", /\/dashboard\/supervisor\/tickets\/[^/]+$/);
  });

  test("tutor: list", async ({ page }) => {
    await login(page, "teacher@lms.com", "teacher123");
    await expectRenders(page, "/dashboard/tutor/tickets");
  });

  test("parent: list", async ({ page }) => {
    await login(page, "parent1@lms.com", "admin123");
    await expectRenders(page, "/dashboard/parent/tickets");
  });
});

test.describe("Parent sessions", () => {
  test("parent: sessions page, and the 'Absent or late?' dialog opens on its first choice, keeps focus and closes on Escape (nothing is sent)", async ({ page }) => {
    await login(page, "parent1@lms.com", "admin123");
    await expectRenders(page, "/dashboard/parent/sessions");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name: "Sessions" })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Upcoming" })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Past four weeks" })).toBeVisible();
    const report = main.getByRole("button", { name: /^Absent or late/ }).first();
    if (await report.count()) {
      await report.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      // WF-14b: focus starts on the first choice (Absent), checked by default.
      await expect(dialog.getByRole("radio", { name: "Absent" })).toBeFocused();
      await expect(dialog.getByRole("radio", { name: "Absent" })).toBeChecked();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(report).toBeFocused();
    }
  });
});

test.describe("Governance screens", () => {
  test("centre admin: approvals and audit log", async ({ page }) => {
    await login(page, "centeradmin@lms.com", "admin123");
    await expectRenders(page, "/dashboard/supervisor/governance/approvals");
    await expectRenders(page, "/dashboard/supervisor/governance/audit");
  });

  test("teacher cannot open the audit log", async ({ page }) => {
    await login(page, "teacher@lms.com", "teacher123");
    await page.goto("/dashboard/supervisor/governance/audit");
    await expect(page).not.toHaveURL(/\/governance\/audit/);
  });
});

test.describe("Exercise player and catch-ups", () => {
  test("student: homework links to the exercise player", async ({ page }) => {
    await login(page, "student@lms.com", "student123");
    await followFirst(page, "/dashboard/student/homework", /\/dashboard\/student\/exercises\/[^/?]+/);
    // Lesson player frame: one h1, Exit, Ask for help, Today's goals, and a Start primary.
    await expect(page.locator("h1")).toHaveCount(1);
    // The player's own Ask for help (the shell's tabs have one too).
    await expect(page.getByRole("main").getByRole("link", { name: "Ask for help" })).toHaveAttribute("href", "/dashboard/student/help");
    await expect(page.getByRole("heading", { name: "Today's goals" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^(Start|Try again)$/ })).toHaveAttribute("data-primary");
  });

  test("student: catch-up detail", async ({ page }) => {
    await login(page, "student3@lms.com", "student123");
    await followFirst(page, "/dashboard/student/catchups", /\/dashboard\/student\/catchups\/[^/]+$/);
  });

  test("tutor: catch-up detail", async ({ page }) => {
    await login(page, "teacher@lms.com", "teacher123");
    await followFirst(page, "/dashboard/tutor/catchups", /\/dashboard\/tutor\/catchups\/[^/]+$/);
  });
});
