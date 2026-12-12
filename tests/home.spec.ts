import { test, expect } from "./helpers/test";

test.describe("Home Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should display the AetherLearn branding", async ({ page }) => {
    await expect(page.getByRole("banner").getByRole("img", { name: "AetherLearn" })).toBeVisible();
  });

  test("should display the main heading", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tutoring that your child looks forward to");
  });

  test("should have a Sign In button in the navigation", async ({ page }) => {
    const signInLink = page.getByRole("banner").getByRole("link", { name: "Sign In" });
    await expect(signInLink).toBeVisible();
    await expect(signInLink).toHaveAttribute("href", "/login");
  });

  test("the main call to action books a demo", async ({ page }) => {
    await expect(page.getByRole("main").getByRole("link", { name: "Book a demo" }).first()).toHaveAttribute("href", "/contact#book");
    await expect(page.getByRole("link", { name: "Try a question" })).toHaveAttribute("href", "#try");
  });

  test("should speak to parents, children and centres", async ({ page }) => {
    for (const name of [/^For parents/, /^For kids/, "How a session works", "For other tutoring centres", "Questions parents ask"]) {
      await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
    }
  });

  test("the session stepper switches steps", async ({ page }) => {
    await page.getByRole("button", { name: /Get help/ }).click();
    await expect(page.getByRole("button", { name: /Get help/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(/Tap I need help and your tutor comes to you/)).toBeVisible();
  });

  test("Try a question checks an answer on the server", async ({ page }) => {
    const box = page.locator("section", { has: page.getByRole("heading", { name: "Try a question" }) });
    const radios = box.getByRole("radio");
    if (await radios.count()) await radios.first().check();
    else await box.getByLabel("Your answer").fill("1");
    await box.getByRole("button", { name: "Check my answer" }).click();
    await expect(box.getByText(/That's right!|Not quite/)).toBeVisible();
  });

  test("should link every feature page", async ({ page }) => {
    for (const name of ["Multi-Centre Support", "Role-Based Access", "Academic Intelligence", "Course Management", "Gamification", "Live Sessions", "Financial Tracking"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
  });

  test("should display footer", async ({ page }) => {
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("img", { name: "AetherLearn" })).toBeVisible();
    await expect(footer.getByRole("link", { name: "Privacy policy" })).toHaveAttribute("href", "/privacy");
  });

  test("Book a demo opens the form", async ({ page }) => {
    await page.getByRole("main").getByRole("link", { name: "Book a demo" }).first().click();
    await expect(page).toHaveURL("/contact#book");
    await expect(page.getByRole("heading", { name: "Book a demo", level: 2 })).toBeVisible();
  });

  test("a feature card should open its feature page", async ({ page }) => {
    await page.getByRole("link", { name: /^Gamification/ }).click();
    await expect(page).toHaveURL("/features/gamification");
  });
});
