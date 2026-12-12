// Shared Playwright login (TC-0). Clicking "Sign In" before the page hydrates submits without
// NextAuth's CSRF token ("MissingCSRF"), so wait for the network to settle, and retry once.
import { expect, type Page } from "@playwright/test";

export const USERS = {
  superAdmin: ["admin@lms.com", "admin123"],
  centreAdmin: ["centeradmin@lms.com", "admin123"],
  supervisor: ["supervisor@lms.com", "admin123"],
  finance: ["finance@lms.com", "admin123"],
  teacher: ["teacher@lms.com", "teacher123"],
  teacher2: ["teacher2@lms.com", "teacher123"],
  assessor: ["assessor@lms.com", "admin123"],
  parent1: ["parent1@lms.com", "admin123"],
  student: ["student@lms.com", "student123"],
  student2: ["student2@lms.com", "student123"],
  student3: ["student3@lms.com", "student123"],
  student4: ["student4@lms.com", "student123"],
  // One per age band (prisma/seed-demo-extras.ts: birth dates set relative to the day the seed runs).
  studentYoung: ["student.young@lms.com", "student123"],
  studentMiddle: ["student.middle@lms.com", "student123"],
  studentTeen: ["student.teen@lms.com", "student123"],
} as const satisfies Record<string, readonly [string, string]>;

async function attempt(page: Page, email: string, password: string): Promise<boolean> {
  // Leave the old page first (its in-flight requests could put the session cookie back), then sign out: a signed-in
  // /login has no form (WEB-9).
  await page.goto("about:blank");
  await page.context().clearCookies();
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByRole("textbox", { name: /Email Address/i }).fill(email);
  await page.getByRole("textbox", { name: /Password/i }).fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  try {
    await page.waitForURL("**/dashboard**", { timeout: 45_000 });
    // /dashboard redirects to the role's home: let that finish, or the test's first evaluate dies with the old page.
    await page.waitForLoadState("networkidle");
    return true;
  } catch {
    return false;
  }
}

/**
 * GD-3: parents and students get a first-visit tour, a modal <dialog> that blocks clicks until Skip. A fresh seed
 * resets it, so whether a spec meets it would depend on which spec ran first: mark it seen, then reload (the tour opens
 * after hydration, so it may not be open yet).
 */
export async function skipTour(page: Page): Promise<void> {
  if (!(await page.request.post("/api/users/tour")).ok()) return; // 403 for staff: no tour
  await page.reload({ waitUntil: "networkidle" });
}

export async function login(page: Page, who: keyof typeof USERS): Promise<void> {
  const [email, password] = USERS[who];
  if (!(await attempt(page, email, password))) expect(await attempt(page, email, password), `login as ${email}`).toBe(true);
  await skipTour(page);
}
