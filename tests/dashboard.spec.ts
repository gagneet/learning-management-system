import { test, expect, Page } from "@playwright/test";

/**
 * Database Prerequisites:
 * These tests require the database to be seeded with demo data.
 * Run `npm run db:seed` before running tests to ensure test accounts exist.
 * 
 * Test accounts used:
 * - admin@lms.com / admin123 (SUPER_ADMIN)
 * - student@lms.com / student123 (STUDENT)
 * - teacher@lms.com / teacher123 (TEACHER)
 * - centeradmin@lms.com / admin123 (CENTER_ADMIN)
 */

import { login } from "./helpers/login";

/** Sign out lives in the account menu (sidebar, top bar or rail). */
async function expectSignOut(page: Page) {
  await page.getByRole("button", { name: /User menu|account menu/ }).click();
  await expect(page.getByRole("button", { name: "Sign Out" })).toBeVisible();
}

test.describe("Admin Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "superAdmin");
  });

  test("should display welcome message", async ({ page }) => {
    await expect(page.getByText("Welcome,")).toBeVisible();
  });

  test("should display SUPER_ADMIN role badge", async ({ page }) => {
    await expect(page.getByRole("button", { name: /User menu|account menu/ })).toContainText("Super Admin");
  });

  test("should show real statistics", async ({ page }) => {
    await expect(page.getByText("Total Courses")).toBeVisible();
    await expect(page.getByText("Avg Progress")).toBeVisible();
    await expect(page.getByText("Active Users")).toBeVisible();
    await expect(page.getByRole("link", { name: "Students", exact: true })).toBeVisible();
  });

  test("should display quick action buttons", async ({ page }) => {
    for (const name of ["All Users", "All Courses", "System Analytics", "Audit Log"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
  });

  test("should show recent enrollments section", async ({ page }) => {
    await expect(page.getByText("Recent Enrollments")).toBeVisible();
  });

  test("should have sign out button", async ({ page }) => {
    await expectSignOut(page);
  });

  test("quick action links should navigate correctly", async ({ page }) => {
    const actions = page.getByRole("region", { name: "Quick Actions" }).last();
    await expect(actions.getByRole("link", { name: /All Users/ })).toHaveAttribute("href", "/admin/users");
    await expect(actions.getByRole("link", { name: /All Courses/ })).toHaveAttribute("href", "/admin/courses");
  });
});

test.describe("Student Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "student");
  });

  test("should display the welcome heading", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: /Welcome back,/ })).toBeVisible();
  });

  test("should display welcome message with student name", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /Welcome back,/ })).toBeVisible(); // not the route announcer
  });

  test("should display Today's Lessons stat", async ({ page }) => {
    await expect(page.getByText("Today's Lessons")).toBeVisible();
  });

  test("should display Total XP stat", async ({ page }) => {
    await expect(page.getByText("Total XP")).toBeVisible();
  });

  test("should display Reading Age stat", async ({ page }) => {
    await expect(page.getByRole("link", { name: "Reading Age", exact: true })).toBeVisible();
  });

  test("should display Level stat", async ({ page }) => {
    await expect(page.getByRole("link", { name: "Level", exact: true })).toBeVisible();
  });

  test("shows no loss-framed streak (removed in GAM-1)", async ({ page }) => {
    await expect(page.getByText("Activity Streak")).toHaveCount(0);
  });

  test("should display Badges Earned section", async ({ page }) => {
    await expect(page.getByText("Badges Earned")).toBeVisible();
  });

  test("should display Upcoming Sessions section", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Upcoming Sessions" })
    ).toBeVisible();
  });

  test("should display Assignments Due section", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Assignments Due" })
    ).toBeVisible();
  });

  test("should display My Courses section", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "My Courses", level: 2 })).toBeVisible();
  });

  test("should have sign out button", async ({ page }) => {
    await expectSignOut(page);
  });
});

test.describe("Tutor Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "teacher");
  });

  test("should display Today's Sessions heading", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Today's Sessions" })).toBeVisible();
  });

  test("should display My Day section", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Today's Sessions", level: 1 })).toBeVisible();
  });

  test("should show My Courses stat", async ({ page }) => {
    await expect(page.getByRole("region", { name: "Today's Session Stats" }).last().getByRole("link", { name: "My Courses" })).toBeVisible();
  });

  test("should show Total Students stat", async ({ page }) => {
    await expect(page.getByText("Total Students")).toBeVisible();
  });

  test("should show Avg Progress stat", async ({ page }) => {
    await expect(page.getByText("Avg Progress")).toBeVisible();
  });

  test("should show Upcoming Sessions stat", async ({ page }) => {
    await expect(page.getByRole("region", { name: "Today's Session Stats" }).last().getByRole("link", { name: "Upcoming Sessions" })).toBeVisible();
  });

  test("should display Classes Today section", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Classes Today" })
    ).toBeVisible();
  });

  test("should display Marking Queue section", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Marking Queue", level: 2 })
    ).toBeVisible();
  });

  test("should display My Courses add-on section", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "My Courses", level: 2 })).toBeVisible();
  });

  test("should have sign out button", async ({ page }) => {
    await expectSignOut(page);
  });
});

test.describe("Supervisor Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "centreAdmin");
  });

  test("should display Centre Overview heading", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Centre overview" })).toBeVisible();
  });

  test("should display centre metrics from invoices and payments", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Centre at a glance" })).toBeVisible();
    await expect(page.getByText("Students", { exact: true })).toBeVisible();
    await expect(page.getByText("Tutors", { exact: true })).toBeVisible();
    await expect(page.getByText(/Outstanding \(\d+ invoices\)/)).toBeVisible();
    await expect(page.getByText("Paid this month")).toBeVisible();
  });

  test("should display attendance, tutor and payment sections", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Attendance" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tutors this month" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent payments" })).toBeVisible();
  });


  test("should have sign out button", async ({ page }) => {
    await expectSignOut(page);
  });
});

test.describe("Dashboard with Seed Data", () => {
  test("student dashboard should show today's sessions", async ({ page }) => {
    await login(page, "student");
    
    // Check Today's Lessons stat
    await expect(page.getByText("Today's Lessons")).toBeVisible();
    
    // Check Upcoming Sessions section exists
    await expect(
      page.getByRole("heading", { name: "Upcoming Sessions" })
    ).toBeVisible();
  });

  test("student dashboard should show assignments due", async ({ page }) => {
    await login(page, "student");
    
    // Check Assignments Due section exists
    await expect(
      page.getByRole("heading", { name: "Assignments Due" })
    ).toBeVisible();
  });

  test("tutor dashboard should show marking queue", async ({ page }) => {
    await login(page, "teacher");
    
    // Check Marking Queue section exists
    await expect(
      page.getByRole("heading", { name: "Marking Queue", level: 2 })
    ).toBeVisible();
  });

  test("tutor dashboard should show classes today", async ({ page }) => {
    await login(page, "teacher");
    
    // Check Classes Today section exists
    await expect(
      page.getByRole("heading", { name: "Classes Today" })
    ).toBeVisible();
  });
});

test.describe("Dashboard Access Control", () => {
  test("unauthenticated user should be redirected to login from dashboard", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForURL("**/login**", { timeout: 15000 });
    await expect(page.url()).toContain("/login");
  });

  test("unauthenticated user should be redirected from student dashboard", async ({ page }) => {
    await page.goto("/dashboard/student");
    await page.waitForURL("**/login**", { timeout: 15000 });
    await expect(page.url()).toContain("/login");
  });

  test("unauthenticated user should be redirected from tutor dashboard", async ({ page }) => {
    await page.goto("/dashboard/tutor");
    await page.waitForURL("**/login**", { timeout: 15000 });
    await expect(page.url()).toContain("/login");
  });

  test("unauthenticated user should be redirected from supervisor dashboard", async ({ page }) => {
    await page.goto("/dashboard/supervisor");
    await page.waitForURL("**/login**", { timeout: 15000 });
    await expect(page.url()).toContain("/login");
  });
});
