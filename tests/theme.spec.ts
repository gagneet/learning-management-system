// @featuretrace:theme-mode — E2E: Light / Gray / Dark actually change what the user sees, and the choice survives a reload.
// Layer: test
// Data flow: ThemeToggle → ThemeContext.setThemeMode → <html class="dark|theme-gray"> + /api/users/theme
// Related: contexts/ThemeContext.tsx
//          components/ThemeToggle.tsx
//          app/layout.tsx
import { test, expect, type Page } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { login } from "./helpers/login";
import { openAccountMenu } from "./helpers/shell";

const htmlHas = (page: Page, cls: string) => page.evaluate((c) => document.documentElement.classList.contains(c), cls);

/** Relative luminance of the page's main surface (0 = black, 1 = white). */
async function surfaceLuminance(page: Page): Promise<number> {
  return page.evaluate(() => {
    // The first solid background behind <main> (skip transparent/gradient wrappers).
    let el: Element | null = document.querySelector("main");
    let parts: number[] = [];
    while (el) {
      parts = (getComputedStyle(el).backgroundColor.match(/\d+(\.\d+)?/g) ?? []).map(Number);
      if (parts.length === 3 || (parts.length === 4 && parts[3] > 0.9)) break;
      el = el.parentElement;
    }
    const rgb = parts.length >= 3 ? parts.slice(0, 3) : [255, 255, 255];
    const lin = rgb.map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  });
}

test.describe.configure({ mode: "serial" });
// student2: a11y.spec.ts sets student@lms.com's theme in parallel.

test.describe("Theme modes", () => {
  test.afterAll(async () => {
    await prisma.user.update({ where: { email: "student2@lms.com" }, data: { themePreference: "LIGHT" } });
  });

  test("Dark turns the page dark, is announced as pressed, and survives a reload", async ({ page }) => {
    await login(page, "student2");
    const light = await surfaceLuminance(page);
    await openAccountMenu(page);
    // The choice is saved (PATCH), then written into the session cookie (POST /api/auth/session); reload after both.
    const saved = page.waitForResponse((r) => r.url().endsWith("/api/auth/session") && r.request().method() === "POST");
    await page.getByRole("button", { name: "Dark theme", exact: true }).click();
    await expect.poll(() => htmlHas(page, "dark")).toBe(true);
    await expect(page.getByRole("button", { name: "Dark theme", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => surfaceLuminance(page)).toBeLessThan(0.1);
    expect(light).toBeGreaterThan(0.8);

    await saved;
    await page.reload();
    await expect.poll(() => htmlHas(page, "dark")).toBe(true);
  });

  test("Gray is a softer light theme, and Light restores the default", async ({ page }) => {
    await login(page, "student2");
    await openAccountMenu(page);
    await page.getByRole("button", { name: "Gray theme", exact: true }).click();
    await expect.poll(() => htmlHas(page, "theme-gray")).toBe(true);
    expect(await htmlHas(page, "dark")).toBe(false);
    // Between white and dark: a softer surface (polled: colours transition over 0.3 s).
    await expect.poll(async () => { const l = await surfaceLuminance(page); return l > 0.4 && l < 0.85; }).toBe(true);

    await openAccountMenu(page);
    await page.getByRole("button", { name: "Light theme", exact: true }).click();
    await expect.poll(() => htmlHas(page, "theme-light")).toBe(true);
    await expect.poll(() => surfaceLuminance(page)).toBeGreaterThan(0.85);
  });
});
