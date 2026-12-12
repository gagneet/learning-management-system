// @featuretrace:wcag-audit — E2E: axe-core WCAG 2.2 AA checks on each role's main pages, in Light and Dark.
// Layer: test
// Data flow: role login → page → AxeBuilder (wcag2a/2aa/21a/21aa/22aa) → violations
// Related: contexts/ThemeContext.tsx
//          app/globals.css
//          components/Header.tsx
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { prisma } from "@/lib/prisma";
import { login, USERS } from "./helpers/login";

const PAGES: Record<string, string[]> = {
  student: ["/dashboard", "/dashboard/student/sessions", "/dashboard/student/homework", "/dashboard/student/homework?status=GRADED", "/dashboard/student/help", "/dashboard/student/goals"],
  teacher: ["/dashboard", "/dashboard/tutor/my-day", "/dashboard/tutor/help", "/dashboard/tutor/help?status=RESOLVED", "/dashboard/tutor/marking", "/dashboard/tutor/sessions", "/dashboard/tutor/planner", "/dashboard/tutor/students", "/dashboard/tutor/students?q=zz-none", "/dashboard/tutor/history?sort=title&dir=asc", "/dashboard/tutor/tickets", "/dashboard/tutor/catchups?status=overdue", "/dashboard/tutor/content-library?view=exercises", "/dashboard/tutor/marking?q=a"],
  supervisor: ["/dashboard", "/dashboard/supervisor/today", "/dashboard/supervisor/help", "/dashboard/supervisor/fees", "/dashboard/supervisor/transactions", "/dashboard/supervisor/governance/audit", "/dashboard/supervisor/tickets?sort=subject&dir=asc"],
  parent1: ["/dashboard", "/dashboard/parent/sessions", "/dashboard/parent/payments", "/dashboard/parent/payments?show=paid"],
  centreAdmin: ["/admin/settings", "/admin/users", "/admin/users?role=TEACHER&sort=name&dir=asc", "/dashboard/supervisor/transactions?view=payments&sort=amount", "/dashboard/supervisor/fees?status=PAID&q=INV", "/dashboard/supervisor/governance/approvals?status=APPROVED", "/admin/courses?status=PUBLISHED", "/admin/classes", "/admin/login-logs?result=failed"],
};
const THEMES = ["LIGHT", "GRAY", "DARK"] as const;

// Each theme writes the same users' themePreference, so run this file's tests one at a time
// (fullyParallel is on globally); "default" mode keeps going after a failure, unlike "serial".
test.describe.configure({ mode: "default" });
const WCAG_22_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function audit(page: Page, url: string): Promise<string[]> {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  // AUD-wcag-5: the root layout's "Skip to content" link needs its target, on the main landmark.
  if ((await page.locator("main#main-content").count()) !== 1) return [`skip-target ${url} :: no single <main id="main-content">`];
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${v.id} (${v.impact}) ${url} :: ${n.target.join(" ")} — ${n.failureSummary?.split("\n")[1]?.trim() ?? ""} :: ${n.html.slice(0, 160)}`));
}

// AUD-wcag-5: the skip link works on the assessor queue (no <main> before) and the next Tab lands inside main.
test("skip link moves focus into main", async ({ page }) => {
  await login(page, "assessor");
  await page.goto("/dashboard/assessor");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main-content$/); // the in-page jump has happened before the next Tab
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest("main#main-content"))).toBe(true);
});

for (const theme of THEMES) {
  test.describe(`WCAG 2.2 AA — ${theme}`, () => {
    test("public pages", async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("themeMode", t), theme);
      const found = [...(await audit(page, "/")), ...(await audit(page, "/login"))];
      expect(found, found.join("\n")).toEqual([]);
    });

    for (const [who, urls] of Object.entries(PAGES)) {
      test(`${who} pages`, async ({ page }) => {
        test.setTimeout(30_000 + urls.length * 15_000); // login + one axe pass per page
        const email = USERS[who as keyof typeof USERS][0];
        await prisma.user.update({ where: { email }, data: { themePreference: theme } });
        try {
          await login(page, who as keyof typeof USERS);
          const found: string[] = [];
          for (const url of urls) found.push(...(await audit(page, url)));
          expect(found, found.join("\n")).toEqual([]);
        } finally {
          await prisma.user.update({ where: { email }, data: { themePreference: "LIGHT" } });
        }
      });
    }

    // Help-request detail (UX-3): any of student@lms.com's requests in a teacher@lms.com session.
    for (const [who, base] of [["teacher", "/dashboard/tutor/help"], ["student", "/dashboard/student/help"]] as const) {
      test(`${who} help request detail`, async ({ page }) => {
        const r = await prisma.helpRequest.findFirst({
          where: { student: { email: USERS.student[0] }, session: { tutor: { email: USERS.teacher[0] } } },
          select: { id: true },
        });
        test.skip(!r, "no seeded help request");
        const email = USERS[who][0];
        await prisma.user.update({ where: { email }, data: { themePreference: theme } });
        try {
          await login(page, who);
          const found = await audit(page, `${base}/${r!.id}`);
          expect(found, found.join("\n")).toEqual([]);
        } finally {
          await prisma.user.update({ where: { email }, data: { themePreference: "LIGHT" } });
        }
      });
    }
  });
}
