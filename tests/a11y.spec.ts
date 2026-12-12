// @featuretrace:wcag-audit — E2E: axe-core WCAG 2.2 AA checks on every demo role's main pages, at 1440, 390 and 320 px, in Light, Gray and Dark.
// Layer: test
// Data flow: role login → page → theme classes on <html> → AxeBuilder (wcag2a/2aa/21a/21aa/22aa) → violations; 320 px also checks reflow (global)
// AUD-wcag-7: every role (incl. finance, assessor, super admin and the three student age bands), three widths, and the
// theme set in the browser (as `applyThemeMode` does), so the spec no longer writes `User.themePreference`.
// Related: contexts/ThemeContext.tsx
//          app/globals.css
//          components/Header.tsx
import { test, expect, type Page } from "./helpers/test";
import AxeBuilder from "@axe-core/playwright";
import { prisma } from "@/lib/prisma";
import { login, USERS } from "./helpers/login";

const STUDENT_PAGES = ["/dashboard", "/dashboard/student/sessions", "/dashboard/student/homework", "/dashboard/student/help", "/dashboard/student/goals", "/dashboard/student/gamification", "/dashboard/student/assessment", "/dashboard/student/catchups"];

const PAGES: Partial<Record<keyof typeof USERS, string[]>> = {
  superAdmin: ["/dashboard", "/admin/users", "/admin/settings", "/admin/skill-map", "/admin/analytics", "/admin/enquiries", "/admin/assessments"],
  centreAdmin: ["/admin/settings", "/admin/users", "/admin/users?role=TEACHER&sort=name&dir=asc", "/dashboard/supervisor/transactions?view=payments&sort=amount", "/dashboard/supervisor/fees?status=PAID&q=INV", "/dashboard/supervisor/governance/approvals?status=APPROVED", "/admin/courses?status=PUBLISHED", "/admin/classes", "/admin/login-logs?result=failed", "/dashboard/supervisor/reports", "/dashboard/supervisor/rewards"],
  supervisor: ["/dashboard", "/dashboard/supervisor/today", "/dashboard/supervisor/help", "/dashboard/supervisor/fees", "/dashboard/supervisor/transactions", "/dashboard/supervisor/governance/audit", "/dashboard/supervisor/tickets?sort=subject&dir=asc", "/dashboard/supervisor/assessment-analytics", "/dashboard/supervisor/class-assessment", "/dashboard/supervisor/assessment-risk", "/dashboard/supervisor/assessment-kpis"],
  finance: ["/dashboard", "/dashboard/supervisor/fees", "/dashboard/supervisor/transactions", "/dashboard/supervisor/governance/approvals"],
  teacher: ["/dashboard", "/dashboard/tutor/my-day", "/dashboard/tutor/help", "/dashboard/tutor/help?status=RESOLVED", "/dashboard/tutor/marking", "/dashboard/tutor/sessions", "/dashboard/tutor/planner", "/dashboard/tutor/students", "/dashboard/tutor/students?q=zz-none", "/dashboard/tutor/history?sort=title&dir=asc", "/dashboard/tutor/tickets", "/dashboard/tutor/catchups?status=overdue", "/dashboard/tutor/content-library?view=exercises", "/dashboard/tutor/marking?q=a", "/dashboard/tutor/homework", "/dashboard/tutor/rewards"],
  assessor: ["/dashboard/assessor", "/dashboard/assessor/promotions", "/dashboard/assessor/moderation", "/dashboard/assessor/rubrics", "/dashboard/assessor/turnaround"],
  parent1: ["/dashboard", "/dashboard/parent/sessions", "/dashboard/parent/payments", "/dashboard/parent/payments?show=paid", "/dashboard/parent/assessment", "/dashboard/parent/tickets", "/dashboard/parent/permissions"],
  student: ["/dashboard", "/dashboard/student/sessions", "/dashboard/student/homework", "/dashboard/student/homework?status=GRADED", "/dashboard/student/help", "/dashboard/student/goals"],
  // One student per age band: each has its own shell (young rail, middle tabs, dark teen shell).
  studentYoung: STUDENT_PAGES,
  studentMiddle: STUDENT_PAGES,
  studentTeen: STUDENT_PAGES,
};
const THEMES = ["LIGHT", "GRAY", "DARK"] as const;
type Theme = (typeof THEMES)[number];
// 1440 = desktop, 390 = phone, 320 = WCAG 1.4.10 reflow width (400 % zoom of 1280).
const WIDTHS = [1440, 390, 320] as const;
const WCAG_22_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/**
 * The same classes `applyThemeMode` (contexts/ThemeContext.tsx) puts on <html>. Signed-in pages take the theme from the
 * session, so it is set after load; nothing on the scanned pages branches on the theme in JS (wcag report, method).
 */
async function setTheme(page: Page, mode: Theme): Promise<void> {
  await page.evaluate((m) => {
    const root = document.documentElement;
    const name = m.toLowerCase();
    root.classList.remove("theme-light", "theme-gray", "theme-dark");
    root.classList.add(`theme-${name}`);
    root.classList.toggle("dark", m === "DARK");
    root.style.colorScheme = m === "DARK" ? "dark" : "light";
    root.setAttribute("data-theme", name);
  }, mode);
}

/** One load, then an axe pass per theme (the theme is CSS only, so no reload). At 320 px the page must not scroll sideways. */
async function audit(page: Page, url: string, width: number): Promise<string[]> {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  // AUD-wcag-5: the root layout's "Skip to content" link needs its target, on the main landmark.
  if ((await page.locator("main#main-content").count()) !== 1) return [`skip-target ${url} :: no single <main id="main-content">`];
  // Colours ease over 150 ms (body, `transition-colors`): switch them off so axe never reads a half-changed theme.
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
  const found: string[] = [];
  if (width === 320) {
    const scroll = await page.evaluate(() => document.scrollingElement?.scrollWidth ?? 0);
    if (scroll > 320) found.push(`reflow ${url} :: page is ${scroll} px wide at 320 px (1.4.10)`);
  }
  for (const theme of THEMES) {
    await setTheme(page, theme);
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
    found.push(...violations.flatMap((v) => v.nodes.map((n) => `${v.id} (${v.impact}) ${theme} ${url} :: ${n.target.join(" ")} — ${n.failureSummary?.split("\n")[1]?.trim() ?? ""} :: ${n.html.slice(0, 160)}`)));
  }
  return found;
}

const expectClean = (found: string[]) => expect(found, found.join("\n")).toEqual([]);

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

for (const width of WIDTHS) {
  test.describe(`WCAG 2.2 AA at ${width} px (Light, Gray, Dark)`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const url of ["/", "/login", "/features", "/features/live-sessions", "/for-centres", "/about", "/contact", "/support", "/docs", "/docs/parent", "/privacy", "/terms"]) {
      test(`public page ${url}`, async ({ page }) => {
        expectClean(await audit(page, url, width));
      });
    }

    for (const [who, urls] of Object.entries(PAGES) as [keyof typeof USERS, string[]][]) {
      test(`${who} pages`, async ({ page }) => {
        test.setTimeout(60_000 + urls.length * 30_000); // login + one load and three axe passes per page
        await login(page, who);
        const found: string[] = [];
        for (const url of urls) found.push(...(await audit(page, url, width)));
        expectClean(found);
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
        await login(page, who);
        expectClean(await audit(page, `${base}/${r!.id}`, width));
      });
    }

    // The live console: the seed starts a hybrid session for teacher@lms.com 25 minutes before it runs.
    test("teacher live session console", async ({ page }) => {
      const s = await prisma.session.findFirst({ where: { status: "LIVE", tutor: { email: USERS.teacher[0] } }, select: { id: true } });
      test.skip(!s, "no live session: re-seed");
      await login(page, "teacher");
      expectClean(await audit(page, `/dashboard/tutor/sessions/${s!.id}/live`, width));
    });
  });
}
