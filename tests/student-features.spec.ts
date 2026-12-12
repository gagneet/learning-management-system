import { login } from "./helpers/login";
import { test, expect, Page } from "@playwright/test";
import type { SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Student Feature Pages Tests
 * Tests for Phase 1 student features: goals, homework, awards, gamification
 *
 * Prerequisites: npm run db:seed (demo data must exist)
 * Accounts: student@lms.com / student123
 */

async function loginAsStudent(page: Page) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByRole("textbox", { name: /Email Address/i }).fill("student@lms.com");
  await page.getByRole("textbox", { name: /Password/i }).fill("student123");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL("**/dashboard**", { timeout: 15000 });
}

test.describe("Student Goals Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStudent(page);
  });

  test("should navigate to goals page", async ({ page }) => {
    await page.goto("/dashboard/student/goals");
    await expect(page).toHaveURL(/.*goals.*/);
  });

  test("should display goals page without error", async ({ page }) => {
    await page.goto("/dashboard/student/goals");
    await expect(page.locator("body")).not.toContainText(/Internal Server Error|Application error/);
    await expect(page.locator("body")).not.toContainText(/This page could not be found/);
  });
});

test.describe("Student Homework Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStudent(page);
  });

  test("should navigate to homework page", async ({ page }) => {
    await page.goto("/dashboard/student/homework");
    await expect(page).toHaveURL(/.*homework.*/);
  });

  test("should display homework tracker without error", async ({ page }) => {
    await page.goto("/dashboard/student/homework");
    await expect(page.locator("body")).not.toContainText(/Internal Server Error|Application error/);
    await expect(page.locator("body")).not.toContainText(/This page could not be found/);
  });
});

test.describe("Student Awards Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStudent(page);
  });

  test("should navigate to awards page", async ({ page }) => {
    await page.goto("/dashboard/student/awards");
    await expect(page).toHaveURL(/.*awards.*/);
  });

  test("the prize shop is closed by default (centre opt-in)", async ({ page }) => {
    // R2-9: an old link explains that there is no shop, instead of a 404.
    const res = await page.goto("/dashboard/student/awards");
    expect(res?.status()).toBe(200);
    await expect(page.getByText("Your centre doesn't have a prize shop.")).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/Internal Server Error|Application error/);
  });
});

test.describe("Student Gamification Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStudent(page);
  });

  test("should navigate to gamification page", async ({ page }) => {
    await page.goto("/dashboard/student/gamification");
    await expect(page).toHaveURL(/.*gamification.*/);
  });

  test("should display gamification stats without error", async ({ page }) => {
    await page.goto("/dashboard/student/gamification");
    await expect(page.locator("body")).not.toContainText(/Internal Server Error|Application error/);
    await expect(page.locator("body")).not.toContainText(/This page could not be found/);
  });
});

test.describe("Student Achievements (one page, no leaderboard)", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStudent(page);
  });

  test("the old achievements page is gone; My Achievements holds badges", async ({ page }) => {
    const res = await page.goto("/dashboard/student/achievements");
    expect(res?.status()).toBe(404);
    await page.goto("/dashboard/student/gamification");
    await expect(page.getByRole("heading", { name: "Badges", exact: true })).toBeVisible();
  });

  test("no ranked list of children is shown", async ({ page }) => {
    await page.goto("/dashboard/student/gamification");
    await expect(page.locator("body")).not.toContainText(/Leaderboard|Day Streak/i);
  });
});

test.describe("Student Sessions Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStudent(page);
  });

  test("should navigate to sessions page", async ({ page }) => {
    await page.goto("/dashboard/student/sessions");
    await expect(page).toHaveURL(/.*sessions.*/);
  });

  test("should display sessions without error", async ({ page }) => {
    await page.goto("/dashboard/student/sessions");
    await expect(page.locator("body")).not.toContainText(/Internal Server Error|Application error/);
    await expect(page.locator("body")).not.toContainText(/This page could not be found/);
  });
});

// Redesign: the home has no Quick Actions grid; the 9–13 shell's tabs (and its More menu) carry these links.
test.describe("Student Dashboard Quick Actions", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStudent(page);
    await page.goto("/dashboard/student");
  });

  test("the old Quick Actions section is gone", async ({ page }) => {
    await expect(page.getByText("Quick Actions")).toHaveCount(0);
  });

  test("should show Browse Courses action", async ({ page }) => {
    await page.getByRole("navigation", { name: "Main" }).getByText("More", { exact: true }).click();
    await expect(page.getByRole("link", { name: /Browse Courses/i }).first()).toBeVisible();
  });

  test("should show Homework action", async ({ page }) => {
    await expect(page.getByRole("link", { name: /Homework/i }).first()).toBeVisible();
  });

  test("should show My Goals action", async ({ page }) => {
    await expect(page.getByRole("link", { name: /My Goals/i }).first()).toBeVisible();
  });

  test("Browse Courses should link to /courses", async ({ page }) => {
    // Ages 9–13 keep it under the tabs' "More" menu (closed), so include hidden links.
    const coursesLink = page.getByRole("link", { name: /Browse Courses/i, includeHidden: true }).first();
    await expect(coursesLink).toHaveAttribute("href", "/courses");
  });

  test("Homework link should point to homework page", async ({ page }) => {
    const hwLink = page.getByRole("link", { name: /Homework/i }).first();
    await expect(hwLink).toHaveAttribute("href", "/dashboard/student/homework");
  });
});

test.describe("Student Help Request Page", () => {
  // The form only shows while the student is in a LIVE session; make one of their sessions live for this block.
  let sessionId: string | null = null;
  let previousStatus: SessionStatus = "SCHEDULED";

  test.beforeAll(async () => {
    const e = await prisma.studentSessionEnrollment.findFirst({
      where: { student: { email: "student3@lms.com" }, session: { status: "SCHEDULED" } },
      select: { session: { select: { id: true, status: true } } },
      orderBy: { session: { startTime: "asc" } },
    });
    if (!e) return;
    sessionId = e.session.id;
    previousStatus = e.session.status;
    await prisma.session.update({ where: { id: sessionId }, data: { status: "LIVE" } });
  });

  test.afterAll(async () => {
    if (sessionId) await prisma.session.update({ where: { id: sessionId }, data: { status: previousStatus } });
  });

  test.beforeEach(async ({ page }) => {
    expect(sessionId, "seed must give student3@ a scheduled session to make live").toBeTruthy();
    await login(page, "student3"); // not student@: the TC-3 presence spec uses their live sessions
  });

  test("should navigate to help request page", async ({ page }) => {
    await page.goto("/dashboard/student/help");
    await expect(page).toHaveURL(/.*student\/help.*/);
  });

  test("should display help request form", async ({ page }) => {
    await page.goto("/dashboard/student/help");
    await expect(page.getByRole("heading", { name: "Request Help" })).toBeVisible();
    await expect(page.getByRole("group", { name: "New Help Request" })).toBeVisible();
  });

  test("D1: students are not asked for a priority", async ({ page }) => {
    await page.goto("/dashboard/student/help");
    await expect(page.getByLabel("Priority")).toHaveCount(0);
  });

  test("should display submit button", async ({ page }) => {
    await page.goto("/dashboard/student/help");
    await expect(page.getByRole("button", { name: /I need help/ })).toBeVisible();
  });

  test("should be accessible from Request Help action card", async ({ page }) => {
    await page.goto("/dashboard/student");
    const helpLink = page.getByRole("link", { name: /Request Help/i }).first();
    if (await helpLink.isVisible()) {
      await expect(helpLink).toHaveAttribute("href", "/dashboard/student/help");
    }
  });
});

test.describe("Student Chat Page", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStudent(page);
  });
});

test.describe("User Profile and Settings", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStudent(page);
  });

  test("should navigate to profile page", async ({ page }) => {
    await page.goto("/dashboard/profile");
    await expect(page).toHaveURL(/.*profile.*/);
    await expect(page.locator("body")).not.toContainText(/Internal Server Error|Application error/);
    await expect(page.locator("body")).not.toContainText(/This page could not be found/);
  });

  test("should navigate to settings page", async ({ page }) => {
    await page.goto("/dashboard/settings");
    await expect(page).toHaveURL(/.*settings.*/);
    await expect(page.locator("body")).not.toContainText(/Internal Server Error|Application error/);
    await expect(page.locator("body")).not.toContainText(/This page could not be found/);
  });
});
