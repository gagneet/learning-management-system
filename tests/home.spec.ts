import { test, expect } from "@playwright/test";

test.describe("Home Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should display the AetherLearn branding", async ({ page }) => {
    await expect(page.getByRole("navigation").getByRole("img", { name: "AetherLearn" })).toBeVisible();
  });

  test("should display the main heading", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Intelligent Multi-Centre Learning Platform" })).toBeVisible();
  });

  test("should have a Sign In button in the navigation", async ({ page }) => {
    const signInLink = page.getByRole("navigation").getByRole("link", { name: "Sign In" });
    await expect(signInLink).toBeVisible();
    await expect(signInLink).toHaveAttribute("href", "/login");
  });

  test("should have a Get Started call to action linking to login", async ({ page }) => {
    await expect(page.getByRole("link", { name: "Get Started Free" })).toHaveAttribute("href", "/login");
    await expect(page.getByRole("link", { name: "Explore Features" })).toHaveAttribute("href", "/features");
  });

  test("should display feature highlights", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Core Platform Capabilities" })).toBeVisible();
    for (const name of ["Multi-Centre Support", "Role-Based Access", "Academic Intelligence"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
  });

  test("should display key features section", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Comprehensive Feature Set" })).toBeVisible();
    for (const name of ["Course Management", "Gamification", "Live Sessions", "Financial Tracking"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
  });

  test("should display footer", async ({ page }) => {
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("img", { name: "Aether Learn" })).toBeVisible();
    await expect(footer.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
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
