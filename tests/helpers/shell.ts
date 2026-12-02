// @featuretrace:app-shell — E2E helper: the theme switch and sign-out live in the account menu (sidebar, top bar or rail).
// Layer: test
// Related: components/shell/AccountMenu.tsx
import { expect, type Page } from "@playwright/test";

export async function openAccountMenu(page: Page): Promise<void> {
  const button = page.getByRole("button", { name: /account menu/ }).filter({ visible: true }).first();
  if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
  await expect(page.getByRole("group", { name: "Colour theme" })).toBeVisible();
}

export async function chooseTheme(page: Page, theme: "Light" | "Gray" | "Dark"): Promise<void> {
  await openAccountMenu(page);
  await page.getByRole("button", { name: `${theme} theme`, exact: true }).click();
}
