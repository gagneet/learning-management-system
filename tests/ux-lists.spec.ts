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
