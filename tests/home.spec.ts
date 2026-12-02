import { test, expect } from "@playwright/test";

test.describe("Home Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should display the AetherLearn branding", async ({ page }) => {
    await expect(page.getByRole("banner").getByRole("img", { name: "AetherLearn" })).toBeVisible();
  });

  test("should display the main heading", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Small-group tutoring, in the room and online at once");
    await expect(page.getByText("Intelligent multi-centre learning platform")).toBeVisible();
  });

  test("should have a Sign In button in the navigation", async ({ page }) => {
    const signInLink = page.getByRole("banner").getByRole("link", { name: "Sign In" });
    await expect(signInLink).toBeVisible();
    await expect(signInLink).toHaveAttribute("href", "/login");
  });

  test("should have a Get Started call to action linking to login", async ({ page }) => {
    await expect(page.getByRole("link", { name: "Get Started Free" })).toHaveAttribute("href", "/login");
    await expect(page.getByRole("link", { name: "Explore Features" })).toHaveAttribute("href", "/features");
  });

  test("should display the three role stories, hybrid sessions and proof", async ({ page }) => {
    for (const name of ["For tutors and centres", "For families", "For students", "How hybrid sessions work", "Built to be trusted"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole("heading", { name: "Ideal group: 6 or fewer per tutor" })).toBeVisible();
  });

  test("should link every feature page", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Explore the platform" })).toBeVisible();
    for (const name of ["Multi-Centre Support", "Role-Based Access", "Academic Intelligence", "Course Management", "Gamification", "Live Sessions", "Financial Tracking"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
  });

  test("should display footer", async ({ page }) => {
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("img", { name: "AetherLearn" })).toBeVisible();
    await expect(footer.getByRole("link", { name: "Privacy policy" })).toHaveAttribute("href", "/privacy");
  });

  test("Get Started should navigate to the login page", async ({ page }) => {
    await page.getByRole("link", { name: "Get Started Free" }).click();
    await expect(page).toHaveURL("/login");
  });

  test("a feature card should open its feature page", async ({ page }) => {
    await page.getByRole("link", { name: /^Gamification/ }).click();
    await expect(page).toHaveURL("/features/gamification");
  });
});
