// Playwright's test with one change: after page.goto, wait until a dashboard area's streamed page has replaced its loading
// screen (see ./settled). Specs import { test, expect } from here instead of "@playwright/test".
import { test as base } from "@playwright/test";
import { settled } from "./settled";

export * from "@playwright/test";

export const test = base.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      const res = await goto(url, options);
      await settled(page).catch(() => {}); // a page that navigates away mid-wait has nothing left to settle
      return res;
    };
    // eslint-disable-next-line react-hooks/rules-of-hooks -- Playwright fixture callback, not a React hook
    await use(page);
  },
});
