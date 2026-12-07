import { test, expect, Page } from "@playwright/test";

/**
 * Tutor Dashboard Pages Tests
 * Tests for Phase 1 Individualized Tutoring Platform pages
 *
 * Prerequisites: npm run db:seed (demo data must exist)
 * Accounts: teacher@lms.com / teacher123
 */

async function loginAsTeacher(page: Page) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByRole("textbox", { name: /Email Address/i }).fill("teacher@lms.com");
  await page.getByRole("textbox", { name: /Password/i }).fill("teacher123");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL("**/dashboard**", { timeout: 15000 });
}

test.describe("Tutor My Day Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
  });

  test("Today's Sessions is its own run-sheet, not Home", async ({ page }) => {
    await page.goto("/dashboard/tutor/my-day");
    await expect(page).toHaveURL(/\/dashboard\/tutor\/my-day$/);
    await expect(page.getByRole("heading", { level: 1, name: "Today's sessions" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Today at a glance" })).toHaveCount(0); // Home's tiles stay on Home
  });

  test("each session lists its before/after checks and who's booked", async ({ page }) => {
    await page.goto("/dashboard/tutor/my-day");
    // The seed starts a live session for this tutor, so its roster is open.
    await expect(page.getByRole("heading", { name: /Before the session|After the session/ }).first()).toBeVisible();
    await expect(page.locator("details[open] summary", { hasText: "Who's booked" }).first()).toBeVisible();
  });

  test("Home shows only what's up next, linking to Today's Sessions", async ({ page }) => {
    await page.goto("/dashboard/tutor");
    await expect(page.getByRole("heading", { name: "Up next" })).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: /Today's sessions/i }).first()).toHaveAttribute("href", "/dashboard/tutor/my-day");
  });
});

test.describe("Today in the centre (supervisor)", () => {
  test("lists every session today with its tutor", async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.getByRole("textbox", { name: /Email Address/i }).fill("supervisor@lms.com");
    await page.getByRole("textbox", { name: /Password/i }).fill("admin123");
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL("**/dashboard**", { timeout: 15000 });
    await page.goto("/dashboard/supervisor/today");
    await expect(page.getByRole("heading", { level: 1, name: "Today in the centre" })).toBeVisible();
    await expect(page.getByRole("table", { name: "Today's sessions across the centre" })).toBeVisible();
  });
});

test.describe("Tutor Session Planner Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
  });

  test("should navigate to session planner", async ({ page }) => {
    await page.goto("/dashboard/tutor/planner");
    await expect(page).toHaveURL(/.*planner.*/);
  });

  test("should display planner content without error", async ({ page }) => {
    await page.goto("/dashboard/tutor/planner");
    await expect(page.locator("body")).not.toContainText("Error");
    await expect(page.locator("body")).not.toContainText("404");
  });

  test("should be accessible from Plan Session action card", async ({ page }) => {
    const planLink = page.getByRole("link", { name: /Plan Session/i }).first();
    if (await planLink.isVisible()) {
      await expect(planLink).toHaveAttribute("href", "/dashboard/tutor/planner");
    }
  });
});

test.describe("Tutor Session History Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
  });

  test("should navigate to session history", async ({ page }) => {
    await page.goto("/dashboard/tutor/history");
    await expect(page).toHaveURL(/.*history.*/);
  });

  test("should display history content without error", async ({ page }) => {
    await page.goto("/dashboard/tutor/history");
    await expect(page.locator("body")).not.toContainText("Error");
    await expect(page.locator("body")).not.toContainText("404");
  });
});

test.describe("Tutor Content Library Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
  });

  test("should navigate to content library", async ({ page }) => {
    await page.goto("/dashboard/tutor/content-library");
    await expect(page).toHaveURL(/.*content-library.*/);
  });

  test("should display content library without error", async ({ page }) => {
    await page.goto("/dashboard/tutor/content-library");
    await expect(page.locator("body")).not.toContainText("Error");
    await expect(page.locator("body")).not.toContainText("404");
  });
});

test.describe("Tutor Assessment Creation Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
  });

  test("should navigate to assessment creation", async ({ page }) => {
    await page.goto("/dashboard/tutor/assessments/create");
    await expect(page).toHaveURL(/.*assessments.*create.*/);
  });

  test("should display assessment wizard without error", async ({ page }) => {
    await page.goto("/dashboard/tutor/assessments/create");
    await expect(page.locator("body")).not.toContainText("Error");
    await expect(page.locator("body")).not.toContainText("404");
  });
});

test.describe("Tutor Student Management", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
  });

  test("should navigate to students list", async ({ page }) => {
    await page.goto("/dashboard/tutor/students");
    await expect(page).toHaveURL(/.*students.*/);
  });

  test("should display students page without error", async ({ page }) => {
    await page.goto("/dashboard/tutor/students");
    await expect(page.locator("body")).not.toContainText("Error");
    await expect(page.locator("body")).not.toContainText("404");
  });
});

test.describe("Tutor Sessions Management", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
  });

  test("should navigate to sessions list", async ({ page }) => {
    await page.goto("/dashboard/tutor/sessions");
    await expect(page).toHaveURL(/.*sessions.*/);
  });

  test("should display sessions without error", async ({ page }) => {
    await page.goto("/dashboard/tutor/sessions");
    await expect(page.locator("body")).not.toContainText("Error");
    await expect(page.locator("body")).not.toContainText("404");
  });
});

test.describe("Tutor Marking Queue", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
  });

  test("should navigate to marking queue", async ({ page }) => {
    await page.goto("/dashboard/tutor/marking");
    await expect(page).toHaveURL(/.*marking.*/);
  });

  test("should display marking page without error", async ({ page }) => {
    await page.goto("/dashboard/tutor/marking");
    await expect(page.locator("body")).not.toContainText("Error");
    await expect(page.locator("body")).not.toContainText("404");
  });
});

test.describe("Tutor Resources Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
  });

  test("should navigate to resources", async ({ page }) => {
    await page.goto("/dashboard/tutor/resources");
    await expect(page).toHaveURL(/.*resources.*/);
  });

  test("should display resources without error", async ({ page }) => {
    await page.goto("/dashboard/tutor/resources");
    await expect(page.locator("body")).not.toContainText("Error");
    await expect(page.locator("body")).not.toContainText("404");
  });
});

test.describe("Tutor Action Cards Navigation", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
    // Navigate to tutor dashboard
    await page.goto("/dashboard/tutor");
  });

  // The tutor Home is the workload dashboard; the action cards live in the sidebar (same titles and hrefs).
  test("Home shows the day at a glance", async ({ page }) => {
    await expect(page.getByRole("region", { name: "Today at a glance" })).toBeVisible();
  });

  test("should show the Today's Sessions action card", async ({ page }) => {
    await expect(page.getByRole("link", { name: /Today's Sessions/i }).first()).toHaveAttribute("href", "/dashboard/tutor/my-day");
  });

  test("should show Plan Session action card", async ({ page }) => {
    await expect(page.getByRole("link", { name: /Plan Session/i }).first()).toBeVisible();
  });

  test("should show My Students action card", async ({ page }) => {
    await expect(page.getByRole("link", { name: /My Students/i }).first()).toBeVisible();
  });

  test("should show Marking Queue action card", async ({ page }) => {
    await expect(page.getByRole("link", { name: /Marking Queue/i }).first()).toBeVisible();
  });

});

// ─── Tutor Resources Sub-Pages ───────────────────────────────────────────────

test.describe("Tutor Resources: Assessment Tools Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
  });

  test("should navigate to assessment tools page", async ({ page }) => {
    await page.goto("/dashboard/tutor/resources/assessments");
    await expect(page).toHaveURL(/.*assessments.*/);
  });

  test("should display assessment tools content without error", async ({ page }) => {
    await page.goto("/dashboard/tutor/resources/assessments");
    await expect(page.locator("body")).not.toContainText("Error");
    await expect(page.locator("body")).not.toContainText("404");
  });

  test("should have heading visible", async ({ page }) => {
    await page.goto("/dashboard/tutor/resources/assessments");
    await expect(page.getByRole("heading").first()).toBeVisible();
  });

  test("should be reachable from resources hub", async ({ page }) => {
    await page.goto("/dashboard/tutor/resources");
    // Inside the page, not the shell's sidebar (which also lists assessment pages).
    const link = page.getByRole("main").getByRole("link", { name: /View Tools|Assessment/i }).first();
    if (await link.isVisible()) {
      await expect(link).toHaveAttribute("href", "/dashboard/tutor/resources/assessments");
    }
  });
});

test.describe("Tutor Resources: Lesson Templates Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
  });

  test("should navigate to lesson templates page", async ({ page }) => {
    await page.goto("/dashboard/tutor/resources/templates");
    await expect(page).toHaveURL(/.*templates.*/);
  });

  test("should display lesson templates without error", async ({ page }) => {
    await page.goto("/dashboard/tutor/resources/templates");
    await expect(page.locator("body")).not.toContainText("Error");
    await expect(page.locator("body")).not.toContainText("404");
  });
});

// ─── Tutor Catch-Up Packages Page ────────────────────────────────────────────

test.describe("Tutor Catch-Up Packages Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTeacher(page);
  });

  test("should navigate to catch-up packages page", async ({ page }) => {
    await page.goto("/dashboard/tutor/catchups");
    await expect(page).toHaveURL(/.*catchups.*/);
  });

  test("should display catch-up packages without error", async ({ page }) => {
    await page.goto("/dashboard/tutor/catchups");
    await expect(page.locator("body")).not.toContainText("Error");
    await expect(page.locator("body")).not.toContainText("404");
  });

  test("should show Catch-up Packages action card on tutor dashboard", async ({ page }) => {
    await page.goto("/dashboard/tutor");
    const card = page.getByRole("link", { name: /Catch-up/i }).first();
    if (await card.isVisible()) {
      await expect(card).toHaveAttribute("href", "/dashboard/tutor/catchups");
    }
  });
});
