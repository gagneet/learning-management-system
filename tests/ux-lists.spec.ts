// @featuretrace:list-toolkit — E2E: lists keep their state in the URL — search as you type, Back, sortable headers, empty states.
// Layer: test
// Data flow: browser → tutor students / tickets / history → URL params → server list
// Related: components/list/ListToolbar.tsx, components/list/SearchBox.tsx, components/list/SortHeader.tsx
import { test, expect } from "@playwright/test";
import { login } from "./helpers/login";

test.describe.configure({ timeout: 90_000 });

test("positive: typing searches after a pause, keeps focus, announces the count; Back restores", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/students");
  const count = page.getByRole("status").filter({ hasText: /students?$/ });
  const before = await count.textContent();
  const box = page.getByLabel("Search name or email");
  await box.pressSequentially("zz-nobody", { delay: 30 });
  await expect(page).toHaveURL(/[?&]q=zz-nobody/);
  await expect(box).toBeFocused();
  await expect(count).toHaveText("0 students");
  await expect(page.getByText("No matches.")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/dashboard\/tutor\/students$/);
  await expect(count).toHaveText(before!);
  await expect(box).toHaveValue("");
});

test("edge: % and _ are searched literally", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/students?q=%25");
  await expect(page.getByRole("status").filter({ hasText: /students?$/ })).toHaveText("0 students");
});

test("negative: junk sort/dir/page never break the page", async ({ page }) => {
  await login(page, "teacher");
  const res = await page.goto("/dashboard/tutor/history?sort=password&dir=sideways&page=-4&month=2026-13");
  expect(res?.status()).toBe(200);
  await expect(page.getByLabel("Sort by")).toHaveValue("date");
  await expect(page.getByLabel("Month")).toHaveValue("");
});

test("positive: a column header sorts, and flips aria-sort on the next click", async ({ page }) => {
  await login(page, "supervisor");
  await page.goto("/dashboard/supervisor/tickets");
  const subject = page.getByRole("columnheader", { name: /Subject/ });
  await expect(subject).not.toHaveAttribute("aria-sort");
  await subject.getByRole("link").click();
  await expect(page).toHaveURL(/sort=subject&dir=asc/);
  await expect(page.getByRole("columnheader", { name: /Subject/ })).toHaveAttribute("aria-sort", "ascending");
  await page.getByRole("columnheader", { name: /Subject/ }).getByRole("link").click();
  await expect(page.getByRole("columnheader", { name: /Subject/ })).toHaveAttribute("aria-sort", "descending");
  await expect(page.locator("th[aria-sort]")).toHaveCount(1); // only the sorted column
});

test("positive: a filter applied from the form survives in the URL and Clear resets it", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/sessions");
  await page.getByLabel("Mode").selectOption("PHYSICAL");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/mode=PHYSICAL/);
  await page.reload();
  await expect(page.getByLabel("Mode")).toHaveValue("PHYSICAL");
  await page.getByRole("link", { name: "Clear", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard\/tutor\/sessions$/);
  await expect(page.getByLabel("Mode")).toHaveValue("");
});

// UX-7a — one list per role.
test("admin users: search + role filter; a centre admin never sees another centre", async ({ page }) => {
  await login(page, "centreAdmin");
  await page.goto("/admin/users?role=TEACHER&centerId=other");
  const count = page.getByRole("status").filter({ hasText: /users?$/ });
  await expect(count).toHaveText(/^\d+ users?$/);
  const roles = await page.locator("tbody tr td:nth-child(3)").allTextContents();
  expect(roles.length).toBeGreaterThan(0);
  // The role column is a tinted chip that names the role as people say it (TEACHER → "Tutor").
  expect(roles.every((r) => r.trim() === "Tutor")).toBe(true);
  const centres = new Set((await page.locator("tbody tr td:nth-child(4)").allTextContents()).map((c) => c.trim()));
  expect(centres.size).toBe(1);
  await page.getByLabel("Search name or email").pressSequentially("teacher2", { delay: 30 });
  await expect(page).toHaveURL(/q=teacher2/);
  await expect(count).toHaveText("1 user");
});

test("tutor catch-ups: the Overdue tile opens the overdue list and the count matches", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/catchups");
  const tile = page.locator("article").filter({ has: page.getByRole("link", { name: "Overdue", exact: true }) });
  const n = (await tile.locator("span.leading-tight").textContent())?.trim(); // StatTile value
  await tile.getByRole("link", { name: "Overdue", exact: true }).click();
  await expect(page).toHaveURL(/status=overdue/);
  await expect(page.getByLabel("Status")).toHaveValue("overdue");
  await expect(page.getByRole("status").filter({ hasText: /catch-ups?$/ })).toHaveText(new RegExp(`^${n} catch-ups?$`));
});

test("student homework: To do / Marked tabs live in the URL; Back returns to To do", async ({ page }) => {
  await login(page, "student");
  await page.goto("/dashboard/student/homework");
  await page.getByRole("link", { name: /^Marked \(/ }).click();
  await expect(page).toHaveURL(/status=GRADED/);
  await expect(page.getByRole("link", { name: /^Marked \(/ })).toHaveAttribute("aria-current", "true");
  await page.reload();
  await expect(page.getByRole("link", { name: /^Marked \(/ })).toHaveAttribute("aria-current", "true");
  await page.goBack();
  await expect(page.getByRole("link", { name: /^To do \(/ })).toHaveAttribute("aria-current", "true");
});

test("negative: junk homework status falls back to To do", async ({ page }) => {
  await login(page, "student");
  await page.goto("/dashboard/student/homework?status=DROP");
  await expect(page.getByRole("link", { name: /^To do \(/ })).toHaveAttribute("aria-current", "true");
});

test("parent payments: 'Paid' shows only paid invoices and keeps the outstanding total", async ({ page }) => {
  await login(page, "parent1");
  await page.goto("/dashboard/parent/payments");
  // Redesign: the selected child's invoices; status chips read "Paid", the total is the "Outstanding" tile.
  const outstanding = await page.getByTestId("outstanding").allTextContents();
  await page.getByRole("link", { name: "Paid", exact: true }).click();
  await expect(page).toHaveURL(/show=paid/);
  const statuses = await page.getByTestId("invoice-status").allTextContents();
  expect(statuses.every((s) => s.trim() === "Paid")).toBe(true);
  expect(await page.getByTestId("outstanding").allTextContents()).toEqual(outstanding);
});

// UX-7b — finance and governance lists.
test("transactions: Refunds/Payments views, method filter and amount sort stay in the URL", async ({ page }) => {
  await login(page, "finance");
  await page.goto("/dashboard/supervisor/transactions");
  await expect(page.getByRole("link", { name: "Refunds", exact: true })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Payments", exact: true }).click();
  await expect(page).toHaveURL(/view=payments/);
  await expect(page.getByRole("status").filter({ hasText: /payments?$/ })).toHaveText(/^\d+ payments?$/);
  await page.getByRole("columnheader", { name: /Amount/ }).getByRole("link").click();
  await expect(page).toHaveURL(/view=payments.*sort=amount|sort=amount.*view=payments/);
  await expect(page.getByRole("columnheader", { name: /Amount/ })).toHaveAttribute("aria-sort", "descending");
  const amounts = (await page.locator("tbody tr td:nth-child(4)").allTextContents()).map((t) => Number(t.replace(/[^\d.]/g, "")));
  expect(amounts).toEqual([...amounts].sort((a, b) => b - a));
});

test("negative: transactions with junk params still render", async ({ page }) => {
  await login(page, "finance");
  const res = await page.goto("/dashboard/supervisor/transactions?view=ledger&method=GOLD&from=2026-99-01&sort=hack");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("link", { name: "Refunds", exact: true })).toHaveAttribute("aria-current", "page");
});

test("approvals: a search survives switching status tabs", async ({ page }) => {
  await login(page, "centreAdmin");
  await page.goto("/dashboard/supervisor/governance/approvals?q=zz-nobody");
  await expect(page.getByText("No matches.")).toBeVisible();
  await page.getByRole("link", { name: "Approved", exact: true }).click();
  await expect(page).toHaveURL(/status=APPROVED/);
  await expect(page).toHaveURL(/q=zz-nobody/);
  await expect(page.getByLabel("Search requester, approver or resource")).toHaveValue("zz-nobody");
});

test("fees: status chips keep the search; Clear resets everything", async ({ page }) => {
  await login(page, "finance");
  await page.goto("/dashboard/supervisor/fees?q=INV");
  await page.getByRole("navigation", { name: "Filter invoices by status" }).getByRole("link", { name: "Paid", exact: true }).click(); // chips use words since the redesign
  await expect(page).toHaveURL(/q=INV/);
  await expect(page).toHaveURL(/status=PAID/);
  const statuses = await page.locator("tbody tr td:nth-child(6)").allTextContents();
  expect(statuses.every((s) => s.trim() === "Paid")).toBe(true);
  await page.getByRole("link", { name: "Clear", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard\/supervisor\/fees$/);
});

// UX-7c — admin lists and URL-backed client filters.
test("admin courses: status filter + title search; classes: search; both paged server-side", async ({ page }) => {
  await login(page, "centreAdmin");
  await page.goto("/admin/courses?status=PUBLISHED");
  await expect(page.getByLabel("Status")).toHaveValue("PUBLISHED");
  await expect(page.getByRole("status").filter({ hasText: /courses?$/ })).toHaveText(/^\d+ courses?$/);
  await page.goto("/admin/courses?q=%25");
  await expect(page.getByRole("status").filter({ hasText: /courses?$/ })).toHaveText("0 courses");
  await page.goto("/admin/classes?q=zz-nobody");
  await expect(page.getByText("No matches.")).toBeVisible();
  await page.goto("/admin/classes?sort=name&dir=desc");
  await expect(page.getByRole("columnheader", { name: /Class name/ })).toHaveAttribute("aria-sort", "descending");
});

test("admin login logs: Failed filter shows only failures", async ({ page }) => {
  await login(page, "centreAdmin");
  await page.goto("/admin/login-logs?result=failed");
  await expect(page.getByLabel("Result")).toHaveValue("failed");
  const results = await page.locator("tbody tr").allTextContents();
  expect(results.every((r) => !/\bSuccess\b/.test(r))).toBe(true);
});

test("assessment risk: the tab lives in the URL; Back returns to All", async ({ page }) => {
  await login(page, "centreAdmin");
  await page.goto("/dashboard/supervisor/assessment-risk");
  const tab = (name: RegExp) => page.locator("button[aria-pressed]").filter({ hasText: name });
  await tab(/^No progress/).click();
  await expect(page).toHaveURL(/show=no-progress/);
  await expect(tab(/^No progress/)).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(tab(/^No progress/)).toHaveAttribute("aria-pressed", "true");
  await page.goBack();
  await expect(tab(/^All/)).toHaveAttribute("aria-pressed", "true");
});

// UX-7d — tutor marking, content library, student profile tabs.
test("marking: a student search narrows every section and the totals", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/marking");
  await page.getByLabel("Search student").pressSequentially("zz-nobody", { delay: 30 });
  await expect(page).toHaveURL(/q=zz-nobody/);
  await expect(page.getByRole("status").filter({ hasText: /to mark$/ })).toHaveText("0 items to mark");
  await expect(page.getByRole("navigation", { name: "Filter by type" }).getByRole("link", { name: "Homework 0" })).toHaveAttribute("href", /q=zz-nobody&type=homework/);
});

test("content library: Exercises view, course filter and search stay in the URL", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/content-library");
  await expect(page.getByRole("group", { name: "Show" }).getByRole("link", { name: "Courses", exact: true })).toHaveAttribute("aria-current", "true"); // Segmented view switch
  await page.getByRole("link", { name: "All Exercises" }).click();
  await expect(page).toHaveURL(/view=exercises/);
  await expect(page.getByRole("status").filter({ hasText: /exercises?$/ })).toHaveText(/^\d+ exercises?$/);
  await page.getByLabel("Search exercise title").pressSequentially("zz-nobody", { delay: 30 });
  await expect(page).toHaveURL(/view=exercises.*q=zz-nobody|q=zz-nobody.*view=exercises/);
  await expect(page.getByText("No matches.")).toBeVisible();
});

test("student profile: the tab is in the URL, so reload and Back keep it", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/students");
  await page.getByRole("main").getByRole("table").getByRole("link").first().click(); // the student's name opens the profile
  await page.waitForURL(/\/dashboard\/tutor\/students\/[^/?]+$/);
  await page.getByRole("button", { name: /Goals/ }).click();
  await expect(page).toHaveURL(/tab=goals/);
  await page.reload();
  await expect(page.getByRole("button", { name: /Goals/ })).toHaveAttribute("aria-pressed", "true");
  await page.goBack();
  await expect(page.getByRole("button", { name: /Overview/ })).toHaveAttribute("aria-pressed", "true");
});
