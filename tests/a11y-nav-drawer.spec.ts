// @featuretrace:app-shell — E2E (AUD-wcag-3): the phone / 200 % zoom nav drawer is a modal dialog: focus moves in and stays, Escape closes it, focus returns to "Open menu".
// Layer: test
// Data flow: teacher login at 390 px → "Open menu" → <dialog aria-label="Menu"> → Tab / Escape / link (global)
// Related: components/shell/SideNav.tsx
//          components/shell/TopBar.tsx
//          tests/api/nav-drawer.test.ts
import { test, expect, type Page } from "@playwright/test";
import { login } from "./helpers/login";

const inDrawer = (page: Page) => page.evaluate(() => !!document.activeElement?.closest('dialog[aria-label="Menu"]'));

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, "teacher");
});

test("negative: Enter on \"Open menu\" moves focus into the drawer, and 20 Tabs never leave it", async ({ page }) => {
  const open = page.getByRole("button", { name: "Open menu" });
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await open.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  await expect(open).toHaveAttribute("aria-expanded", "true");
  expect(await inDrawer(page)).toBe(true);
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("Tab");
    // Tab may pass through the browser chrome between the last and first stop; it never lands on the page behind.
    const where = await page.evaluate(() => (document.activeElement === document.body ? "body" : document.activeElement?.closest('dialog[aria-label="Menu"]') ? "drawer" : "page"));
    expect(where, `Tab ${i + 1}`).not.toBe("page");
  }
});

test("positive: Escape closes the drawer and focus returns to \"Open menu\"", async ({ page }) => {
  const open = page.getByRole("button", { name: "Open menu" });
  await open.click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
  await expect(open).toBeFocused();
  await expect(open).toHaveAttribute("aria-expanded", "false");
});

test("edge: following a drawer link closes it on the new page; the page behind is usable again", async ({ page }) => {
  await page.getByRole("button", { name: "Open menu" }).click();
  const drawer = page.getByRole("dialog", { name: "Menu" });
  const link = drawer.getByRole("navigation", { name: "Main" }).getByRole("link").filter({ hasNotText: /^Home$/ }).first();
  const href = await link.getAttribute("href");
  await link.click();
  await page.waitForURL(`**${href}`);
  await expect(drawer).toBeHidden();
  expect(await inDrawer(page)).toBe(false);
  await page.getByRole("button", { name: "Open menu" }).focus();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
});

test("edge: Escape in the account menu inside the drawer closes the menu only", async ({ page }) => {
  await page.getByRole("button", { name: "Open menu" }).click();
  const drawer = page.getByRole("dialog", { name: "Menu" });
  const account = drawer.getByRole("button", { name: /account menu/ });
  await account.click();
  await drawer.getByRole("link", { name: "My profile" }).focus();
  await page.keyboard.press("Escape");
  await expect(drawer.getByRole("link", { name: "My profile" })).toBeHidden();
  await expect(drawer).toBeVisible();
  await expect(account).toBeFocused();
});
