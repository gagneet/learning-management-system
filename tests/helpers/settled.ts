// Under a dashboard area's loading screen the page streams into a hidden <div id="S:n"> and React swaps it in a moment
// later (sometimes after "load"). Until then a locator can see the hidden copy too: wait for the swap before reading.
// A not-found page leaves an empty hidden placeholder behind, so only a placeholder with content counts.
import type { Page } from "@playwright/test";

export async function settled(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      !document.querySelector("[data-dashboard-loading]") &&
      !Array.from(document.querySelectorAll('div[hidden][id^="S:"]')).some((d) => d.childElementCount > 0),
    undefined,
    { timeout: 10_000 },
  );
}
