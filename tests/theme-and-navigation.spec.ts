import { test, expect, Page } from "@playwright/test";

/**
 * Tests for Theme Toggle and Dashboard Navigation
 *
 * Database Prerequisites:
 * These tests require the database to be seeded with demo data.
 * Run `npm run db:seed` before running tests.
 *
 * Test accounts used:
 * - admin@lms.com / admin123 (SUPER_ADMIN)
 * - student@lms.com / student123 (STUDENT)
 * - teacher@lms.com / teacher123 (TEACHER)
 * - supervisor@lms.com / admin123 (SUPERVISOR)
 */

import { login } from "./helpers/login";

/** A dashboard stat card is a link (keyboard reachable) to the page with the detail. */
async function expectCardLink(page: Page, heading: string, href: string) {
  const card = page.getByRole("link").filter({ has: page.getByRole("heading", { name: heading, exact: true }) }).first();
  await expect(card).toHaveAttribute("href", href);
}

test.describe("Theme Toggle Functionality", () => {
  test("should display theme toggle button in student dashboard", async ({ page }) => {
    await login(page, "student");

    // Look for theme toggle button (it should have Moon or Sun icon)
    const themeToggle = page.locator('button').filter({ hasText: /theme/i }).or(
      page.locator('button[aria-label*="theme"]')
    ).or(
      page.locator('button:has(svg)').filter({ has: page.locator('[class*="sun"]').or(page.locator('[class*="moon"]')) })
    );

    await expect(themeToggle.first()).toBeVisible();
  });

  test("should display theme toggle button in tutor dashboard", async ({ page }) => {
    await login(page, "teacher");

    const themeToggle = page.locator('button').filter({ hasText: /theme/i }).or(
      page.locator('button[aria-label*="theme"]')
    );

    await expect(themeToggle.first()).toBeVisible();
  });

  test("should display theme toggle button in supervisor dashboard", async ({ page }) => {
    await login(page, "supervisor");

    const themeToggle = page.locator('button').filter({ hasText: /theme/i }).or(
      page.locator('button[aria-label*="theme"]')
    );

    await expect(themeToggle.first()).toBeVisible();
  });

  test("should toggle between themes when clicked", async ({ page }) => {
    await login(page, "student");
    const html = page.locator("html");
    await page.getByRole("button", { name: "Dark theme", exact: true }).click();
    await expect.poll(() => html.evaluate((el) => el.classList.contains("dark"))).toBe(true);
    await page.getByRole("button", { name: "Light theme", exact: true }).click();
    await expect.poll(() => html.evaluate((el) => el.classList.contains("dark"))).toBe(false);
  });
});

test.describe("Dashboard Card Navigation - Student", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "student");
  });

  test("Today's Lessons card links to sessions", async ({ page }) => {
    await expectCardLink(page, "Today's Lessons", "/dashboard/student/sessions");
  });

  test("Total XP card links to gamification", async ({ page }) => {
    await expectCardLink(page, "Total XP", "/dashboard/student/gamification");
  });

  test("Badges Earned card links to gamification", async ({ page }) => {
    await expectCardLink(page, "Badges Earned", "/dashboard/student/gamification");
  });
});

test.describe("Dashboard Card Navigation - Tutor", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "teacher");
  });

  test("My Courses card links to courses", async ({ page }) => {
    await expectCardLink(page, "My Courses", "/dashboard/tutor/courses");
  });

  test("Total Students card links to students", async ({ page }) => {
    await expectCardLink(page, "Total Students", "/dashboard/tutor/students");
  });

  test("Upcoming Sessions card links to sessions", async ({ page }) => {
    await expectCardLink(page, "Upcoming Sessions", "/dashboard/tutor/sessions");
  });
});

test.describe("Dashboard Card Navigation - Supervisor", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "supervisor");
  });

  test("Students and Tutors cards link to user management", async ({ page }) => {
    await expectCardLink(page, "Students", "/admin/users");
    await expectCardLink(page, "Tutors", "/admin/users");
  });

  test("no money cards (D5)", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /^Outstanding/ })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Paid this month", exact: true })).toHaveCount(0);
  });
});

test.describe("Dashboard Card Navigation - Centre Admin", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "centreAdmin");
  });

  test("Outstanding card links to fees", async ({ page }) => {
    const card = page.getByRole("link").filter({ has: page.getByRole("heading", { name: /^Outstanding/ }) });
    await expect(card).toHaveAttribute("href", "/dashboard/supervisor/fees");
  });

  test("Paid this month card links to transactions", async ({ page }) => {
    await expectCardLink(page, "Paid this month", "/dashboard/supervisor/transactions");
  });
});

test.describe("Dashboard Footer", () => {
  // Signed-in pages get the slim app footer: help and legal links, no marketing site map.
  for (const who of ["student", "teacher", "supervisor"] as const) {
    test(`shows the app footer in the ${who} dashboard`, async ({ page }) => {
      await login(page, who);
      const footer = page.getByRole("contentinfo");
      await expect(footer.getByRole("link", { name: "Help & support" })).toHaveAttribute("href", "/support");
      await expect(footer.getByRole("heading")).toHaveCount(0);
    });
  }

  test("footer links should be functional", async ({ page }) => {
    await login(page, "student");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Privacy", exact: true })).toHaveAttribute("href", "/privacy");
    await expect(footer.getByRole("link", { name: "Terms", exact: true })).toHaveAttribute("href", "/terms");
  });
});
