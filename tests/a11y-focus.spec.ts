// @featuretrace:wcag-audit — E2E (AUD-wcag-1): the focus ring reads at 3:1 in Light, Gray and Dark; bell items show focus; focus never sits under the sticky top bar.
// Layer: test
// Data flow: role login → page → Tab / Shift+Tab → computed outline vs the ground behind it, focus rect vs header (global)
// Related: app/globals.css
//          components/NotificationBell.tsx
//          components/shell/TopBar.tsx
//          tests/api/focus-visible.test.ts
import { test, expect, type Page } from "@playwright/test";
import { login } from "./helpers/login";

/** Same classes as applyThemeMode (contexts/ThemeContext.tsx), applied in the page only: nothing is saved. */
async function theme(page: Page, mode: "LIGHT" | "GRAY" | "DARK") {
  await page.evaluate((m) => {
    const root = document.documentElement;
    const name = m.toLowerCase();
    root.classList.remove("theme-light", "theme-gray", "theme-dark");
    root.classList.add(`theme-${name}`);
    root.classList.toggle("dark", m === "DARK");
    root.setAttribute("data-theme", name);
  }, mode);
}

/** Tab until the focused element matches `selector` (or give up after `max` stops). */
async function tabTo(page: Page, selector: string, max = 40, key = "Tab") {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(key);
    if (await page.evaluate((s) => !!document.activeElement?.matches(s), selector)) return;
  }
  throw new Error(`never reached ${selector}`);
}

/** Outline colour of the focused element against the first opaque background behind it, as a WCAG ratio. */
const ringContrast = (page: Page) =>
  page.evaluate(() => {
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r, g, b]: number[]) =>
      [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const el = document.activeElement as HTMLElement;
    const style = getComputedStyle(el);
    let ground = el.parentElement;
    while (ground && (rgb(getComputedStyle(ground).backgroundColor)[3] ?? 1) === 0) ground = ground.parentElement;
    const bg = rgb(getComputedStyle(ground ?? document.body).backgroundColor);
    const ring = rgb(style.outlineColor);
    const [a, b] = [lum(ring), lum(bg)].sort((x, y) => y - x);
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth), alpha: ring[3] ?? 1, ratio: (a + 0.05) / (b + 0.05) };
  });

for (const mode of ["LIGHT", "GRAY", "DARK"] as const) {
  test(`negative: the focus ring on a sidebar link reads at 3:1 in ${mode}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await login(page, "teacher");
    await theme(page, mode);
    await tabTo(page, 'aside nav[aria-label="Main"] a');
    const r = await ringContrast(page);
    expect(r.style).toBe("solid");
    expect(r.alpha).toBe(1);
    expect(r.ratio).toBeGreaterThanOrEqual(3);
  });
}

test("positive: a notification in the open bell shows an outline when tabbed to", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, "teacher");
  await page.getByRole("button", { name: /Notifications/ }).click();
  const items = page.locator('div:has(> button[aria-label^="Notifications"]) li > button');
  // The bell fetches after mount: wait for an item, so a slow fetch isn't read as "the seed gave none".
  await expect(items.first(), "seed must give teacher@ a notification (live room help requests)").toBeVisible();
  await tabTo(page, 'div:has(> button[aria-label^="Notifications"]) li > button', 10);
  const r = await ringContrast(page);
  expect(r.style).not.toBe("none");
  expect(r.width).toBeGreaterThanOrEqual(2);
});

test("edge: Shift+Tab up the fees page never leaves focus under the sticky top bar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, "finance");
  await page.goto("/dashboard/supervisor/fees");
  await page.waitForLoadState("networkidle");
  await page.locator("footer a").last().focus();
  const hidden: string[] = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Shift+Tab");
    const stop = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const header = document.querySelector("header");
      if (!header || header.contains(el) || el.closest("aside")) return null;
      const r = el.getBoundingClientRect();
      return r.bottom <= header.getBoundingClientRect().bottom ? `${el.tagName} "${el.textContent?.trim().slice(0, 40) ?? ""}" top=${r.top}` : null;
    });
    if (stop) hidden.push(stop);
  }
  expect(hidden, hidden.join("\n")).toEqual([]);
});
