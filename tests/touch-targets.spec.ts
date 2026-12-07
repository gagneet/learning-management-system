// @featuretrace:touch-targets — E2E: on a tablet (iPad, touch) every control is at least 44×44 CSS px (UX-5).
// Layer: test
// Data flow: role login → page at 820×1180, hasTouch → measure buttons/links/inputs/selects → list offenders
// Related: app/globals.css, components/ui/Card.tsx
// Inline text links inside sentences are exempt (WCAG 2.5.8 inline exception); a checkbox or radio is measured
// by its label, which is its real tap area.
import { test, expect, type Page } from "@playwright/test";
import { login, USERS } from "./helpers/login";

const PAGES: Partial<Record<keyof typeof USERS, string[]>> = {
  student: ["/dashboard", "/dashboard/student/sessions", "/dashboard/student/homework", "/dashboard/student/help", "/dashboard/student/goals"],
  teacher: ["/dashboard", "/dashboard/tutor/my-day", "/dashboard/tutor/help", "/dashboard/tutor/marking", "/dashboard/tutor/sessions", "/dashboard/tutor/students", "/dashboard/tutor/history", "/dashboard/tutor/planner"],
  parent1: ["/dashboard", "/dashboard/parent/sessions", "/dashboard/parent/payments", "/dashboard/parent/assessment"],
  supervisor: ["/dashboard", "/dashboard/supervisor/today", "/dashboard/supervisor/help", "/dashboard/supervisor/tickets", "/dashboard/supervisor/governance/audit"],
};
const MIN = 44;

test.use({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true });

async function smallTargets(page: Page, url: string): Promise<string[]> {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  return page.evaluate((min) => {
    const out: string[] = [];
    const sel = "button, a[href], [role=button], input:not([type=hidden]), select, textarea, summary";
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) {
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || style.display === "none" || el.closest("[aria-hidden=true], .sr-only")) continue;
      // Inline links in running text are exempt.
      if (el.tagName === "A" && style.display === "inline" && el.closest("p, li, td, dd, label, h1, h2, h3, h4, span")) continue;
      // The stretched card link is sized by its card (its ::after), not by its text.
      if (el.classList.contains("card-link")) continue;
      const target = (el as HTMLInputElement).type === "checkbox" || (el as HTMLInputElement).type === "radio" ? el.closest("label") ?? el : el;
      const r = target.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      if (r.height < min - 0.5 || r.width < min - 0.5) {
        const name = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("name") || el.tagName).trim().replace(/\s+/g, " ").slice(0, 40);
        out.push(`${Math.round(r.width)}×${Math.round(r.height)} <${el.tagName.toLowerCase()}> "${name}" ${el.outerHTML.slice(0, 120)}`);
      }
    }
    return out;
  }, MIN).then((list) => list.map((s) => `${url} :: ${s}`));
}

for (const [who, urls] of Object.entries(PAGES) as [keyof typeof USERS, string[]][]) {
  test(`${who}: every control is at least ${MIN}×${MIN} on a tablet`, async ({ page }) => {
    test.setTimeout(30_000 + urls.length * 15_000);
    await login(page, who);
    const found: string[] = [];
    for (const url of urls) found.push(...(await smallTargets(page, url)));
    expect(found, found.join("\n")).toEqual([]);
  });
}

test("keyboard: the 'Active Only' switch is a real control (Space toggles it)", async ({ page }) => {
  await login(page, "superAdmin");
  await page.goto("/admin/assessments");
  const sw = page.getByRole("switch", { name: "Active Only" });
  const before = await sw.getAttribute("aria-checked");
  await sw.focus();
  await page.keyboard.press("Space");
  await expect(sw).toHaveAttribute("aria-checked", before === "true" ? "false" : "true");
});
