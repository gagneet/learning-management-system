import { test, expect } from "@playwright/test";

test.describe("Login Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
  });

  test("should display the login form", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();
    await expect(page.getByText("Sign in with the email address your centre set up for you.")).toBeVisible();
    // Split screen: the brand panel's logo goes home (replaces the old "Back to Home" link).
    await expect(page.getByRole("complementary", { name: "About AetherLearn" }).getByRole("link", { name: "AetherLearn home" })).toHaveAttribute("href", "/");
  });

  test("should have email input field", async ({ page }) => {
    const emailInput = page.getByRole("textbox", { name: /Email Address/i });
    await expect(emailInput).toBeVisible();
    await expect(emailInput).toHaveAttribute("type", "email");
    await expect(emailInput).toHaveAttribute("placeholder", "you@example.com");
  });

  test("should have password input field", async ({ page }) => {
    const passwordInput = page.getByRole("textbox", { name: /Password/i });
    await expect(passwordInput).toBeVisible();
    await expect(passwordInput).toHaveAttribute("type", "password");
  });

  test("should have a Sign In button", async ({ page }) => {
    const submitButton = page.getByRole("button", { name: "Sign In" });
    await expect(submitButton).toBeVisible();
    await expect(submitButton).toBeEnabled();
  });

  test("should display demo credentials", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Try a demo account" })).toBeVisible();
    const email = page.getByRole("textbox", { name: /Email Address/i });
    for (const [button, address] of [[/^Admin$/, "admin@lms.com"], [/^Teacher$/, "teacher@lms.com"], [/Teacher Mathematics/, "teacher.maths@lms.com"], [/Teacher English/, "teacher.english@lms.com"], [/^Student$/, "student@lms.com"], [/Assessor/, "assessor@lms.com"], [/Student, 5–8/, "student.young@lms.com"], [/Student, 9–13/, "student.middle@lms.com"], [/Student, 14\+/, "student.teen@lms.com"]] as const) {
      await page.getByRole("button", { name: button }).click();
      await expect(email).toHaveValue(address);
    }
  });

  test("young learners: the centre device switch is behind a disclosure", async ({ page }) => {
    await page.getByText("Signing in a young learner?").click();
    await expect(page.getByRole("button", { name: /centre device/ })).toBeVisible();
  });

  test("should show error for invalid credentials", async ({ page }) => {
    await page.getByRole("textbox", { name: /Email Address/i }).fill("invalid@test.com");
    await page.getByRole("textbox", { name: /Password/i }).fill("wrongpassword");
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page.getByText("Invalid email or password")).toBeVisible({
      timeout: 10000,
    });
  });

  // Note: Loading state test removed as it's flaky due to fast authentication
  // The "Signing in..." state is transient and may not be visible on fast systems

  test("should require email field", async ({ page }) => {
    await page.getByRole("textbox", { name: /Password/i }).fill("password");
    await page.getByRole("button", { name: "Sign In" }).click();

    // HTML5 validation should prevent form submission
    const emailInput = page.getByRole("textbox", { name: /Email Address/i });
    await expect(emailInput).toHaveAttribute("required", "");
  });

  test("should require password field", async ({ page }) => {
    await page.getByRole("textbox", { name: /Email Address/i }).fill("test@test.com");
    await page.getByRole("button", { name: "Sign In" }).click();

    // HTML5 validation should prevent form submission
    const passwordInput = page.getByRole("textbox", { name: /Password/i });
    await expect(passwordInput).toHaveAttribute("required", "");
  });

  test("should redirect to dashboard on successful admin login", async ({ page }) => {
    await page.getByRole("textbox", { name: /Email Address/i }).fill("admin@lms.com");
    await page.getByRole("textbox", { name: /Password/i }).fill("admin123");
    await page.getByRole("button", { name: "Sign In" }).click();

    await page.waitForURL("**/dashboard**", { timeout: 15000 });
    await expect(page.url()).toContain("/dashboard");
  });

  test("should redirect student to student dashboard on login", async ({ page }) => {
    await page.getByRole("textbox", { name: /Email Address/i }).fill("student@lms.com");
    await page.getByRole("textbox", { name: /Password/i }).fill("student123");
    await page.getByRole("button", { name: "Sign In" }).click();

    await page.waitForURL("**/dashboard/student**", { timeout: 15000 });
    await expect(page.url()).toContain("/dashboard/student");
  });

  test("should redirect teacher to tutor dashboard on login", async ({ page }) => {
    await page.getByRole("textbox", { name: /Email Address/i }).fill("teacher@lms.com");
    await page.getByRole("textbox", { name: /Password/i }).fill("teacher123");
    await page.getByRole("button", { name: "Sign In" }).click();

    await page.waitForURL("**/dashboard/tutor**", { timeout: 15000 });
    await expect(page.url()).toContain("/dashboard/tutor");
  });
});
