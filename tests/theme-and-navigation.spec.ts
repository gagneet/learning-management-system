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
import { chooseTheme, openAccountMenu } from "./helpers/shell";

/** A dashboard stat card is a link (keyboard reachable) to the page with the detail. */
async function expectCardLink(page: Page, heading: string, href: string) {
  // UX-1: a card's link is named by its title only.
  const card = page.getByRole("link", { name: heading, exact: true }).first();
  await expect(card).toHaveAttribute("href", href);
}

test.describe("Theme Toggle Functionality", () => {
  // The theme switch lives in the account menu on every shell (staff sidebar, student tabs/rail, parent nav).
  for (const who of ["student", "student4", "teacher", "supervisor", "parent1"] as const) {
    test(`${who}: the account menu holds the Light / Gray / Dark switch`, async ({ page }) => {
      await login(page, who);
      await openAccountMenu(page);
      await expect(page.getByRole("button", { name: "Dark theme", exact: true })).toBeVisible();
    });
  }

  test("should toggle between themes when clicked", async ({ page }) => {
    await login(page, "student");
    const html = page.locator("html");
    await chooseTheme(page, "Dark");
    await expect.poll(() => html.evaluate((el) => el.classList.contains("dark"))).toBe(true);
    await chooseTheme(page, "Light");
    await expect.poll(() => html.evaluate((el) => el.classList.contains("dark"))).toBe(false);
  });
});

test.describe("Dashboard Card Navigation - Student", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "student");
  });

  // Redesign (Student Home - Middle): no stat tiles and no XP total for children; the home's links go to the detail pages.
  test("Homework 'See all' links to homework", async ({ page }) => {
    await expectCardLink(page, "See all homework", "/dashboard/student/homework");
  });

  test("the level card links to the levels page", async ({ page }) => {
    await expectCardLink(page, "See my levels", "/dashboard/student/assessment");
  });

  test("awards are a tab, not an XP card", async ({ page }) => {
    const tabs = page.getByRole("navigation", { name: "Main" });
    // Review 3 (M-8): the phone menu repeats the tabs (hidden at this width), so count the visible link.
    await expect(tabs.locator("a[href='/dashboard/student/gamification']").filter({ visible: true })).toHaveCount(1);
    await expect(page.locator("main").getByText(/Total XP|Badges Earned/)).toHaveCount(0);
  });
});

test.describe("Dashboard Card Navigation - Tutor", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "teacher");
  });

  // Home is My Day: its four stat tiles lead to their lists.
  test("Sessions today card links to today's sessions", async ({ page }) => {
    await expectCardLink(page, "Sessions today", "/dashboard/tutor/my-day");
  });

  test("Help requests card links to the help inbox", async ({ page }) => {
    await expectCardLink(page, "Help requests", "/dashboard/tutor/help");
  });

  test("To mark card links to marking", async ({ page }) => {
    await expectCardLink(page, "To mark", "/dashboard/tutor/marking");
  });

  test("Need attention card links to students", async ({ page }) => {
    await expectCardLink(page, "Need attention", "/dashboard/tutor/students");
  });
});

test.describe("Dashboard Card Navigation - Supervisor", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "supervisor");
  });

  test("Active students tile and the tutor table link to user management", async ({ page }) => {
    await expectCardLink(page, "Active students", "/admin/users?role=STUDENT");
    // With the D5 money switch on (seed), the Tutors tile gives way to Revenue/Outstanding; the tutor table links instead.
    await expect(page.getByRole("link", { name: "All tutors" })).toHaveAttribute("href", "/admin/users?role=TEACHER");
  });

  test("money cards link to pages the supervisor can open (D5 switch on in the seed)", async ({ page }) => {
    const card = page.getByRole("link", { name: /^Outstanding/ });
    await expect(card).toHaveAttribute("href", /\/dashboard\/supervisor\/fees/);
    await card.click();
    await expect(page).toHaveURL(/\/dashboard\/supervisor\/fees/);
  });
});

test.describe("Dashboard Card Navigation - Centre Admin", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "centreAdmin");
  });

  test("Outstanding card links to fees", async ({ page }) => {
    const card = page.getByRole("link", { name: /^Outstanding/ });
    await expect(card).toHaveAttribute("href", "/dashboard/supervisor/fees");
  });

  test("Revenue card links to transactions", async ({ page }) => {
    const card = page.getByRole("link", { name: /^Revenue, (this|last) term$/ });
    await expect(card).toHaveAttribute("href", "/dashboard/supervisor/transactions");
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
    await login(page, "teacher");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Privacy", exact: true })).toHaveAttribute("href", "/privacy");
    await expect(footer.getByRole("link", { name: "Terms", exact: true })).toHaveAttribute("href", "/terms");
  });

  test("ages 9–13: the student footer keeps Help and Privacy and says who sees their work", async ({ page }) => {
    await login(page, "student");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Privacy", exact: true })).toHaveAttribute("href", "/privacy");
    await expect(footer).toContainText("Your tutor and parent can see your progress.");
  });
});
